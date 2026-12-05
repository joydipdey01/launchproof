-- =====================================================================
-- LaunchProof database schema (run FIRST in Supabase > SQL Editor)
-- Then run admin.sql (after putting YOUR admin ID / password / key in it). Safe to re-run. Copyright Joydip Dey.
-- =====================================================================
create extension if not exists pgcrypto with schema extensions;

-- ---------- tables ----------
create table if not exists profiles(
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'buyer' check (role in ('buyer','founder')),
  full_name text not null default '',
  company text not null default '',
  phone text not null default '',
  address text not null default '',
  locale text not null default 'en' check (locale in ('en','bn','hi')),
  banned boolean not null default false,
  warnings int not null default 0,
  created_at timestamptz not null default now());

create table if not exists products(
  id uuid primary key default gen_random_uuid(),
  founder_id uuid not null references profiles(id) on delete cascade,
  name text not null check (length(name) between 2 and 120),
  category text not null,
  description text not null check (length(description) between 10 and 4000),
  ingredients text check (length(ingredients) <= 2000),
  price numeric(12,2) not null check (price > 0),
  demo_price numeric(12,2) check (demo_price > 0),
  qty int not null default 50 check (qty >= 0),
  mode text not null default 'both' check (mode in ('review','prebook','both')),
  location_text text not null default '',
  lat double precision, lng double precision,
  free_km numeric not null default 0 check (free_km >= 0),
  max_km numeric not null default 0 check (max_km >= 0),         -- 0 = no limit
  delivery_charge numeric(12,2) not null default 0 check (delivery_charge >= 0),
  images text[] not null default '{}',
  ai_status text not null default 'pending' check (ai_status in ('pending','approved','rejected')),
  ai_reason text, ai_checked_at timestamptz,
  status text not null default 'active' check (status in ('active','paused','removed','deleted')),
  created_at timestamptz not null default now());
create index if not exists products_public_idx on products(ai_status,status,created_at desc);

create table if not exists votes(
  product_id uuid references products on delete cascade,
  user_id uuid references profiles on delete cascade,
  value smallint not null check (value in (1,-1)),
  voter_type text not null default 'buyer',
  primary key(product_id,user_id));
create table if not exists ratings(
  product_id uuid references products on delete cascade,
  user_id uuid references profiles on delete cascade,
  stars int not null check (stars between 1 and 5), primary key(product_id,user_id));
create table if not exists comments(
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  body text not null check (length(body) between 1 and 1000),
  created_at timestamptz not null default now());

create table if not exists orders(
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products on delete restrict,
  buyer_id uuid not null references profiles on delete restrict,
  founder_id uuid not null references profiles on delete restrict,
  qty int not null check (qty > 0),
  unit_price numeric(12,2) not null,
  delivery_fee numeric(12,2) not null default 0,
  amount numeric(12,2) not null,
  address text not null, phone text not null,
  distance_km numeric not null default 0,
  status text not null default 'placed' check (status in
    ('placed','packing','processing','out_for_delivery','delivered','received','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
create index if not exists orders_buyer_idx on orders(buyer_id,created_at desc);
create index if not exists orders_founder_idx on orders(founder_id,created_at desc);

create table if not exists reports(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references orders on delete cascade,
  product_id uuid references products on delete set null,
  buyer_id uuid not null references profiles on delete cascade,
  founder_id uuid references profiles on delete cascade,
  reason text not null check (length(reason) between 5 and 1500),
  status text not null default 'open' check (status in ('open','valid','fake','dismissed')),
  created_at timestamptz not null default now());

alter table reports add column if not exists images text[] not null default '{}';   -- proof photos attached by the buyer

create table if not exists notifications(
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles on delete cascade,        -- null = for admin
  kind text not null, message text not null, link text,
  read boolean not null default false,
  created_at timestamptz not null default now());
create index if not exists notif_user_idx on notifications(user_id,created_at desc);

create table if not exists audit_log(
  id uuid primary key default gen_random_uuid(),
  action text not null, target text, note text,
  created_at timestamptz not null default now());

create table if not exists rate_limits(
  key text primary key, window_start timestamptz not null default now(), count int not null default 0);

alter table profiles enable row level security;       alter table products enable row level security;
alter table votes enable row level security;          alter table ratings enable row level security;
alter table comments enable row level security;       alter table orders enable row level security;
alter table reports enable row level security;        alter table notifications enable row level security;
alter table audit_log enable row level security;      alter table rate_limits enable row level security;
-- audit_log, rate_limits: NO policies => unreadable from the browser.

-- ---------- helpers ----------
create or replace function is_ok() returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and not banned) $$;

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into profiles(id,role,full_name,company) values (new.id,
    case when new.raw_user_meta_data->>'role'='founder' then 'founder' else 'buyer' end,
    left(coalesce(new.raw_user_meta_data->>'full_name',''),100),
    left(coalesce(new.raw_user_meta_data->>'company',''),100));
  return new; end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create or replace function notify(u uuid,k text,m text,l text default null) returns void language sql security definer set search_path=public as
$$ insert into notifications(user_id,kind,message,link) values (u,k,m,l) $$;
revoke execute on function notify(uuid,text,text,text) from public, anon, authenticated;
grant execute on function notify(uuid,text,text,text) to service_role;

-- safe public view of profiles: no phone/address/ban flag, and only people who are meant to be visible
-- (sellers, people who commented, yourself, and your own order counterparties). Buyers who never interacted stay private.
drop view if exists public_profiles;
create view public_profiles as
  select id, full_name, company, role from profiles
  where role='founder'
     or id=auth.uid()
     or exists(select 1 from comments c where c.user_id=profiles.id)
     or exists(select 1 from orders o where (o.founder_id=auth.uid() and o.buyer_id=profiles.id) or (o.buyer_id=auth.uid() and o.founder_id=profiles.id));
grant select on public_profiles to anon, authenticated;


-- ---------- table privileges for the browser roles (REQUIRED on new Supabase projects) ----------
-- Newer Supabase projects do not give anon/authenticated access to new tables automatically. Without these grants the
-- logged-in user cannot read their own profile and the dashboard shows "Account setup incomplete". RLS policies still decide which rows are visible.
grant usage on schema public to anon, authenticated;
grant select on products, votes, ratings, comments to anon;
grant select on public_profiles to anon, authenticated;
grant select, update on profiles to authenticated;
grant select, insert, update, delete on products to authenticated;
grant select, insert, delete on votes to authenticated;
grant select, insert, update on ratings to authenticated;
grant select, insert, delete on comments to authenticated;
grant select on orders to authenticated;
grant select, insert on reports to authenticated;
grant select on notifications to authenticated;
grant update(read) on notifications to authenticated;

-- ---------- repair: create a profile for every account that has none (accounts made before the trigger existed) ----------
insert into profiles(id, role, full_name, company)
select u.id, case when u.raw_user_meta_data->>'role'='founder' then 'founder' else 'buyer' end,
       left(coalesce(u.raw_user_meta_data->>'full_name',''),100), left(coalesce(u.raw_user_meta_data->>'company',''),100)
from auth.users u where not exists (select 1 from profiles p where p.id=u.id)
on conflict (id) do nothing;

-- ---------- products.status now also allows 'deleted' (founder deleted a listing that has order history) ----------
alter table products drop constraint if exists products_status_check;
alter table products add constraint products_status_check check (status in ('active','paused','removed','deleted'));

-- ---------- length limits on free-text profile fields ----------
do $$ begin
  alter table profiles add constraint profiles_len_chk check (length(full_name)<=100 and length(company)<=100 and length(phone)<=20 and length(address)<=400) not valid;
exception when duplicate_object then null; end $$;

-- ---------- RLS policies ----------
drop policy if exists p_self_sel on profiles;
create policy p_self_sel on profiles for select using (id=auth.uid());
drop policy if exists p_self_upd on profiles;
create policy p_self_upd on profiles for update using (id=auth.uid()) with check (id=auth.uid());

drop policy if exists pr_sel on products;
create policy pr_sel on products for select using (
  (ai_status='approved' and status='active' and not exists(select 1 from profiles f where f.id=founder_id and f.banned))
  or founder_id=auth.uid()
  or exists(select 1 from orders o where o.product_id=products.id and o.buyer_id=auth.uid()));
drop policy if exists pr_ins on products;
create policy pr_ins on products for insert with check (founder_id=auth.uid() and is_ok() and ai_status='pending' and status='active'
  and exists(select 1 from profiles where id=auth.uid() and role='founder')
  and coalesce((select bool_and(u ~ ('^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/product-images/'||auth.uid()::text||'/')) from unnest(images) u), true));
drop policy if exists pr_upd on products;
create policy pr_upd on products for update using (founder_id=auth.uid() and is_ok());
drop policy if exists pr_del on products;
create policy pr_del on products for delete using (founder_id=auth.uid() and not exists(select 1 from orders o where o.product_id=products.id));

drop policy if exists vo_sel on votes;
create policy vo_sel on votes for select using (true);
drop policy if exists vo_ins on votes;
create policy vo_ins on votes for insert with check (user_id=auth.uid() and is_ok() and exists(select 1 from products where id=product_id and ai_status='approved' and status='active' and founder_id<>auth.uid()));
drop policy if exists vo_del on votes;
create policy vo_del on votes for delete using (user_id=auth.uid());
drop policy if exists ra_sel on ratings;
create policy ra_sel on ratings for select using (true);
drop policy if exists ra_ins on ratings;
create policy ra_ins on ratings for insert with check (user_id=auth.uid() and is_ok() and (exists(select 1 from products where id=product_id and ai_status='approved' and status='active' and founder_id<>auth.uid())
    or exists(select 1 from orders where product_id=ratings.product_id and buyer_id=auth.uid())));
drop policy if exists ra_upd on ratings;
create policy ra_upd on ratings for update using (user_id=auth.uid() and is_ok());
drop policy if exists co_sel on comments;
create policy co_sel on comments for select using (true);
drop policy if exists co_ins on comments;
create policy co_ins on comments for insert with check (user_id=auth.uid() and is_ok() and exists(select 1 from products where id=product_id and ai_status='approved' and status='active'));
drop policy if exists co_del on comments;
create policy co_del on comments for delete using (user_id=auth.uid());

drop policy if exists or_sel on orders;
create policy or_sel on orders for select using (buyer_id=auth.uid() or founder_id=auth.uid());   -- inserts: server only
drop policy if exists re_sel on reports;
create policy re_sel on reports for select using (buyer_id=auth.uid());
drop policy if exists re_ins on reports;
create policy re_ins on reports for insert with check (buyer_id=auth.uid() and is_ok()
  and cardinality(images)<=3
  and coalesce((select bool_and(u ~ ('^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/report-images/'||auth.uid()::text||'/')) from unnest(images) u), true));
drop policy if exists no_sel on notifications;
create policy no_sel on notifications for select using (user_id=auth.uid());
drop policy if exists no_upd on notifications;
create policy no_upd on notifications for update using (user_id=auth.uid()) with check (user_id=auth.uid());
revoke update on notifications from anon, authenticated;
grant update(read) on notifications to authenticated;          -- users can only mark their own notifications read

-- ---------- guards ----------
create or replace function profile_guard() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if auth.role() <> 'service_role' then
    new.role:=old.role; new.banned:=old.banned; new.warnings:=old.warnings; new.id:=old.id;
  end if; return new; end $$;
drop trigger if exists t_profile_guard on profiles;
create trigger t_profile_guard before update on profiles for each row execute function profile_guard();

create or replace function product_guard() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if auth.role() <> 'service_role' then
    -- founders may only change stock and pause/resume; content changes need a new listing (re-checked by AI)
    new.founder_id:=old.founder_id; new.name:=old.name; new.category:=old.category; new.description:=old.description;
    new.ingredients:=old.ingredients; new.price:=old.price; new.demo_price:=old.demo_price; new.mode:=old.mode;
    new.location_text:=old.location_text; new.lat:=old.lat; new.lng:=old.lng; new.free_km:=old.free_km; new.max_km:=old.max_km;
    new.delivery_charge:=old.delivery_charge; new.images:=old.images;
    new.ai_status:=old.ai_status; new.ai_reason:=old.ai_reason; new.ai_checked_at:=old.ai_checked_at;
    if old.status in ('removed','deleted') or new.status not in ('active','paused') then new.status:=old.status; end if;
  end if; return new; end $$;
drop trigger if exists t_product_guard on products;
create trigger t_product_guard before update on products for each row execute function product_guard();

create or replace function report_before() returns trigger language plpgsql security definer set search_path=public as $$
declare o orders;
begin
  select * into o from orders where id=new.order_id and buyer_id=new.buyer_id and status in ('delivered','received');
  if not found then raise exception 'You can report only delivered orders'; end if;
  new.founder_id:=o.founder_id; new.product_id:=o.product_id; new.status:='open'; return new; end $$;
drop trigger if exists t_report_before on reports;
create trigger t_report_before before insert on reports for each row execute function report_before();

create or replace function comment_guard() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if auth.role() <> 'service_role' and (select count(*) from comments where user_id=new.user_id and created_at > now() - interval '10 minutes') >= 10 then
    raise exception 'Too many comments. Please wait a few minutes.'; end if;
  return new; end $$;
drop trigger if exists t_comment_guard on comments;
create trigger t_comment_guard before insert on comments for each row execute function comment_guard();

-- ---------- rate limiting (server only) ----------
-- Make sure the server-side (service role) key can use the tables/functions even on older projects.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
create or replace function rate_limit_hit(p_key text,p_max int,p_window_seconds int) returns boolean
language plpgsql security definer set search_path=public as $$
declare r rate_limits;
begin
  insert into rate_limits(key,window_start,count) values (p_key,now(),1)
  on conflict (key) do update set
    window_start = case when rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then now() else rate_limits.window_start end,
    count = case when rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then 1 else rate_limits.count + 1 end
  returning * into r;
  return r.count <= p_max; end $$;
revoke execute on function rate_limit_hit(text,int,int) from public, anon, authenticated;
grant execute on function rate_limit_hit(text,int,int) to service_role;

-- ---------- orders ----------
create or replace function haversine_km(lat1 float8,lng1 float8,lat2 float8,lng2 float8) returns numeric language sql immutable as $$
  select (2*6371*asin(sqrt(power(sin(radians(lat2-lat1)/2),2)+cos(radians(lat1))*cos(radians(lat2))*power(sin(radians(lng2-lng1)/2),2))))::numeric $$;

-- internal: cancel an order and give the reserved stock back
create or replace function cancel_order_internal(p_order uuid) returns void language plpgsql security definer set search_path=public as $$
declare o orders;
begin
  select * into o from orders where id=p_order for update;
  if not found or o.status in ('cancelled','received','delivered') then return; end if;
  update orders set status='cancelled', updated_at=now() where id=p_order;
  update products set qty=qty+o.qty where id=o.product_id;
end $$;
revoke execute on function cancel_order_internal(uuid) from public, anon, authenticated;
grant execute on function cancel_order_internal(uuid) to service_role;

-- Creates a pre-booking with server-computed prices and reserves stock. Server (service role) only. No payment is taken.
create or replace function create_order_server(p_buyer uuid,p_product uuid,p_qty int,p_address text,p_phone text,
  p_km numeric,p_lat float8,p_lng float8) returns orders language plpgsql security definer set search_path=public as $$
declare p products; b profiles; km numeric; fee numeric:=0; o orders; open_orders int;
begin
  select * into b from profiles where id=p_buyer;
  if not found or b.banned then raise exception 'Account not allowed to order'; end if;
  select * into p from products where id=p_product and ai_status='approved' and status='active' and mode<>'review' for update;
  if not found then raise exception 'Product is not open for pre-booking'; end if;
  if exists(select 1 from profiles where id=p.founder_id and banned) then raise exception 'Seller is not available'; end if;
  if p.founder_id=p_buyer then raise exception 'You cannot book your own product'; end if;
  if p_qty < 1 or p_qty > 100 then raise exception 'Invalid quantity'; end if;
  if p_qty > p.qty then raise exception 'Only % units available',p.qty; end if;
  -- anti-abuse: a buyer can hold only a few open pre-bookings (nobody can block all stock for free)
  select count(*) into open_orders from orders where buyer_id=p_buyer and status in ('placed','packing','processing','out_for_delivery');
  if open_orders >= 5 then raise exception 'You already have 5 open pre-bookings. Wait for delivery or cancel one first.'; end if;
  if p.lat is not null and p.lng is not null and p_lat is not null and p_lng is not null then
    km := round(haversine_km(p.lat,p.lng,p_lat,p_lng),1);
  else km := greatest(coalesce(p_km,0),0); end if;
  if p.max_km > 0 and km > p.max_km then raise exception 'Delivery is available only within % km',p.max_km; end if;
  if km > p.free_km then fee := p.delivery_charge; end if;
  insert into orders(product_id,buyer_id,founder_id,qty,unit_price,delivery_fee,amount,address,phone,distance_km,status)
  values (p.id,p_buyer,p.founder_id,p_qty,coalesce(p.demo_price,p.price),fee,coalesce(p.demo_price,p.price)*p_qty+fee,
          left(p_address,400),left(p_phone,20),km,'placed') returning * into o;
  update products set qty=qty-p_qty where id=p.id;
  perform notify(p.founder_id,'booking','New pre-booking for "'||p.name||'" (qty '||p_qty||'). Please start packing.','/dashboard/orders');
  perform notify(p_buyer,'booking','Your pre-booking for "'||p.name||'" is placed. The seller has been notified.','/dashboard/orders');
  perform notify(null,'booking','New pre-booking: '||p.name||' x'||p_qty||', total Rs '||o.amount);
  return o; end $$;
revoke execute on function create_order_server(uuid,uuid,int,text,text,numeric,float8,float8) from public, anon, authenticated;
grant execute on function create_order_server(uuid,uuid,int,text,text,numeric,float8,float8) to service_role;

-- founder / buyer order status changes (called with the user's own session)
create or replace function set_order_status(p_id uuid,p_status text) returns void language plpgsql security definer set search_path=public as $$
declare o orders;
  rank_of jsonb := '{"placed":1,"packing":2,"processing":3,"out_for_delivery":4,"delivered":5}';
begin
  if not is_ok() then raise exception 'Account suspended'; end if;
  select * into o from orders where id=p_id for update;
  if not found then raise exception 'Order not found'; end if;
  if auth.uid()=o.founder_id and p_status in ('packing','processing','out_for_delivery','delivered')
     and o.status in ('placed','packing','processing','out_for_delivery')
     and (rank_of->>p_status)::int > (rank_of->>o.status)::int then
    update orders set status=p_status, updated_at=now() where id=p_id;
  elsif auth.uid()=o.founder_id and p_status='cancelled' and o.status in ('placed','packing') then
    perform cancel_order_internal(p_id);               -- seller declines / cannot fulfil
  elsif auth.uid()=o.buyer_id and p_status='received' and o.status='delivered' then
    update orders set status='received', updated_at=now() where id=p_id;
  elsif auth.uid()=o.buyer_id and p_status='cancelled' and o.status in ('placed','packing','processing','out_for_delivery')
        and o.created_at > now() - interval '24 hours' then
    perform cancel_order_internal(p_id);                -- buyer may cancel within 24 hours of booking, until it is delivered
  elsif auth.uid()=o.buyer_id and p_status='cancelled' and o.status in ('placed','packing','processing','out_for_delivery') then
    raise exception 'You can cancel only within 24 hours of booking';
  else raise exception 'Not allowed'; end if;
end $$;
grant execute on function set_order_status(uuid,text) to authenticated;

-- ---------- notification triggers ----------
create or replace function t_prod_new() returns trigger language plpgsql security definer set search_path=public as $$
begin perform notify(null,'listing','New listing submitted: '||new.name); return new; end $$;
drop trigger if exists t_prod_new on products;
create trigger t_prod_new after insert on products for each row execute function t_prod_new();

create or replace function t_prod_ai() returns trigger language plpgsql security definer set search_path=public as $$
begin if new.ai_status<>old.ai_status and new.ai_status<>'pending' then
  perform notify(new.founder_id,'listing','AI review of "'||new.name||'": '||new.ai_status||coalesce(' - '||new.ai_reason,''),'/dashboard/listings');
  perform notify(null,'listing','AI review of "'||new.name||'": '||new.ai_status); end if; return new; end $$;
drop trigger if exists t_prod_ai on products;
create trigger t_prod_ai after update on products for each row execute function t_prod_ai();

create or replace function t_order_upd() returns trigger language plpgsql security definer set search_path=public as $$
begin if new.status<>old.status and new.status not in ('placed') then
  perform notify(new.buyer_id,'delivery','Your order is now: '||replace(new.status,'_',' '),'/dashboard/orders');
  perform notify(null,'delivery','Order '||left(new.id::text,8)||' is now '||new.status);
  if new.status in ('received','cancelled') then perform notify(new.founder_id,'delivery','Buyer marked order '||left(new.id::text,8)||' as '||new.status,'/dashboard/orders'); end if;
end if; return new; end $$;
drop trigger if exists t_order_upd on orders;
create trigger t_order_upd after update on orders for each row execute function t_order_upd();

create or replace function t_report_new() returns trigger language plpgsql security definer set search_path=public as $$
declare pn text;
begin
  select name into pn from products where id=new.product_id;
  perform notify(null,'report','New report on "'||coalesce(pn,'a product')||'": '||left(new.reason,120));
  if new.founder_id is not null then
    perform notify(new.founder_id,'report','A buyer reported an order for "'||coalesce(pn,'your product')||'". The admin will review it and take action if the report is found valid.','/dashboard/orders');
  end if;
  return new; end $$;
drop trigger if exists t_report_new on reports;
create trigger t_report_new after insert on reports for each row execute function t_report_new();


-- ---------- ratings get a timestamp (admin can see who rated what, and when) ----------
alter table ratings add column if not exists created_at timestamptz not null default now();

-- ---------- notifications: ratings, interest votes, comments (seller AND admin) ----------
create or replace function notify_once(u uuid,k text,m text,l text default null) returns void language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from notifications where user_id is not distinct from u and message=m and created_at > now() - interval '1 day') then
    insert into notifications(user_id,kind,message,link) values (u,k,m,l);
  end if;
end $$;
revoke execute on function notify_once(uuid,text,text,text) from public, anon, authenticated;
grant execute on function notify_once(uuid,text,text,text) to service_role;

create or replace function t_rating_new() returns trigger language plpgsql security definer set search_path=public as $$
declare pn text; fid uuid; who text;
begin
  if tg_op='UPDATE' and new.stars = old.stars then return new; end if;
  select name, founder_id into pn, fid from products where id=new.product_id;
  select coalesce(nullif(full_name,''),'A buyer') into who from profiles where id=new.user_id;
  if fid is not null then perform notify_once(fid,'rating', who||' rated "'||pn||'" '||new.stars||' out of 5 stars.','/product/'||new.product_id); end if;
  perform notify_once(null,'rating', who||' rated "'||pn||'" '||new.stars||'/5 (seller notified).');
  return new; end $$;
drop trigger if exists t_rating_new on ratings;
create trigger t_rating_new after insert or update on ratings for each row execute function t_rating_new();

create or replace function t_vote_new() returns trigger language plpgsql security definer set search_path=public as $$
declare pn text; fid uuid; who text;
begin
  select name, founder_id into pn, fid from products where id=new.product_id;
  select coalesce(nullif(full_name,''),'Someone') into who from profiles where id=new.user_id;
  if fid is not null then perform notify_once(fid,'interest', who||' is interested in "'||pn||'".','/product/'||new.product_id); end if;
  perform notify_once(null,'interest', who||' clicked Interested on "'||pn||'".');
  return new; end $$;
drop trigger if exists t_vote_new on votes;
create trigger t_vote_new after insert on votes for each row execute function t_vote_new();

create or replace function t_comment_new() returns trigger language plpgsql security definer set search_path=public as $$
declare pn text; fid uuid; who text;
begin
  select name, founder_id into pn, fid from products where id=new.product_id;
  select coalesce(nullif(full_name,''),'Someone') into who from profiles where id=new.user_id;
  if fid is not null and fid <> new.user_id then perform notify(fid,'comment', who||' commented on "'||pn||'": '||left(new.body,120),'/product/'||new.product_id); end if;
  perform notify(null,'comment', who||' commented on "'||pn||'": '||left(new.body,120));
  return new; end $$;
drop trigger if exists t_comment_new on comments;
create trigger t_comment_new after insert on comments for each row execute function t_comment_new();

-- ---------- storage (product photos) ----------
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('product-images','product-images',true,3145728,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set file_size_limit=3145728, allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "img read" on storage.objects;
drop policy if exists "img upload" on storage.objects;
drop policy if exists "img delete" on storage.objects;
create policy "img read" on storage.objects for select using (bucket_id='product-images');
create policy "img upload" on storage.objects for insert to authenticated with check (bucket_id='product-images' and (storage.foldername(name))[1]=auth.uid()::text
  and exists(select 1 from profiles where id=auth.uid() and role='founder' and not banned));
create policy "img delete" on storage.objects for delete to authenticated using (bucket_id='product-images' and (storage.foldername(name))[1]=auth.uid()::text);

-- ---------- storage (report proof photos) ----------
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('report-images','report-images',true,3145728,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set file_size_limit=3145728, allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "rep read" on storage.objects;
drop policy if exists "rep upload" on storage.objects;
drop policy if exists "rep delete" on storage.objects;
create policy "rep read" on storage.objects for select using (bucket_id='report-images');
create policy "rep upload" on storage.objects for insert to authenticated with check (bucket_id='report-images' and (storage.foldername(name))[1]=auth.uid()::text
  and exists(select 1 from profiles where id=auth.uid() and not banned));
create policy "rep delete" on storage.objects for delete to authenticated using (bucket_id='report-images' and (storage.foldername(name))[1]=auth.uid()::text);

-- ---------- realtime ----------
do $$ begin
  alter publication supabase_realtime add table notifications;
exception when others then null; end $$;
