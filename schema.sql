create table profiles(id uuid primary key references auth.users, name text not null);
create table items(id bigint generated always as identity primary key, owner uuid not null default auth.uid() references profiles, kind text not null, month int not null default 0, title text not null, done boolean not null default false);
create table savings(owner uuid references profiles, day int check(day between 1 and 365), amount numeric not null default 0 check(amount>=0), done boolean not null default false, dep date not null, primary key(owner,day));
create table common(month int primary key check(month between 1 and 12), title text not null);
insert into common select row_number() over(), t from unnest(array['Countries of the world','Public Speaking','Critical Thinking','Negotiation','Storytelling','Financial Literacy','Research Skills','Geography','Problem Solving','Digital Literacy','Time Management','Basic First Aid']) t;

create function is_member() returns boolean language sql security definer set search_path=public as $$ select exists(select 1 from profiles where id=auth.uid()) $$;
alter table profiles enable row level security;
alter table items enable row level security;
alter table savings enable row level security;
alter table common enable row level security;
create policy p on profiles for select using(is_member());
create policy i on items for all using(owner=auth.uid()) with check(owner=auth.uid());
create policy s on savings for all using(owner=auth.uid()) with check(owner=auth.uid());
create policy c on common for all using(is_member()) with check(is_member());
grant select on profiles to authenticated;
grant all on items,savings,common to authenticated;

-- sirf totals share hote hain, private details nahi
create function battle(m int) returns table(name text, skill int, goal int, growth int, saved numeric, month_saved numeric)
language sql security definer set search_path=public as $$
select p.name,
 coalesce((select round(100.0*count(*) filter(where done)/nullif(count(*),0)) from items where owner=p.id and kind='skill' and month=m),0)::int,
 coalesce((select round(100.0*count(*) filter(where done)/nullif(count(*),0)) from items where owner=p.id and kind='goal' and month=m),0)::int,
 coalesce((select round(100.0*count(*) filter(where done)/nullif(count(*),0)) from items where owner=p.id and kind in('Fitness','Skincare','Hobbies','Self-Development')),0)::int,
 coalesce((select sum(amount) from savings where owner=p.id and done),0),
 coalesce((select sum(amount) from savings where owner=p.id and done and extract(month from dep)=m),0)
from profiles p where is_member() order by p.name $$;
revoke execute on function battle(int) from public, anon;
grant execute on function battle(int) to authenticated;
