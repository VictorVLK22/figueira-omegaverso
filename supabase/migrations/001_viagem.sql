begin;
create schema if not exists figueira;
revoke all on schema figueira from public, anon, authenticated;
create table figueira.trip (
 id boolean primary key default true check(id), doc jsonb check(jsonb_typeof(doc)='object'),
 rev integer not null default 0 check(rev>=0), epoch integer not null default 1,
 group_hash text check(group_hash ~ '^[a-f0-9]{36}\.[a-f0-9]{128}$')
);
insert into figueira.trip(id) values(true);
create table figueira.archives(id bigint generated always as identity primary key, created_at timestamptz not null default now(), doc jsonb not null);
create table figueira.attempts(bucket text primary key, started timestamptz not null, attempts integer not null check(attempts>0));
alter table figueira.trip enable row level security;
alter table figueira.archives enable row level security;
alter table figueira.attempts enable row level security;
revoke all on all tables in schema figueira from public, anon, authenticated;
create function public.fig_read() returns jsonb language sql security definer set search_path='' as $$
 select to_jsonb(t)-'id' from figueira.trip t where id;
$$;
create function public.fig_save(expected_rev int,expected_epoch int,new_doc jsonb,archive_old boolean,previous_defaults jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare prev jsonb;
begin
 select doc into prev from figueira.trip where id and rev=expected_rev and epoch=expected_epoch for update;
 if not found then return false; end if;
 if jsonb_typeof(new_doc) is distinct from 'object' or octet_length(new_doc::text)>2000000 then raise exception 'invalid document'; end if;
 if archive_old then insert into figueira.archives(doc) values(coalesce(prev,previous_defaults)); end if;
 update figueira.trip set doc=new_doc,rev=rev+1,epoch=epoch+case when archive_old then 1 else 0 end where id;
 return true;
end; $$;
create function public.fig_rotate(expected_epoch int,new_hash text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 update figueira.trip set group_hash=new_hash,epoch=epoch+1,rev=rev+1 where id and epoch=expected_epoch;
 return found;
end; $$;
create function public.fig_throttle(p_bucket text) returns boolean language plpgsql security definer set search_path='' as $$
declare count_now int;
begin
 insert into figueira.attempts as a(bucket,started,attempts) values(p_bucket,now(),1)
 on conflict(bucket) do update set attempts=case when a.started<=now()-interval '15 min' then 1 else least(a.attempts+1,1000) end,
 started=case when a.started<=now()-interval '15 min' then now() else a.started end returning attempts into count_now;
 return count_now<=12;
end; $$;
create function public.fig_login_success(p_bucket text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 update figueira.attempts set attempts=attempts-1 where bucket=p_bucket and attempts>1;
 if not found then delete from figueira.attempts where bucket=p_bucket and attempts=1; end if;
 return true;
end; $$;
revoke all on function public.fig_read(),public.fig_save(int,int,jsonb,boolean,jsonb),public.fig_rotate(int,text),public.fig_throttle(text),public.fig_login_success(text) from public, anon, authenticated;
grant execute on function public.fig_read(),public.fig_save(int,int,jsonb,boolean,jsonb),public.fig_rotate(int,text),public.fig_throttle(text),public.fig_login_success(text) to service_role;
commit;

