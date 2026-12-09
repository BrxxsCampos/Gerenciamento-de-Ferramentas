-- Estrutura do banco do controle de ferramentas (esquema public).
-- Pode ser executada mais de uma vez: nada é apagado nem recriado.
-- As saídas e devoluções passam pelas funções registrar_saida e registrar_devolucao.

create table if not exists public.ferramentas (
  id text primary key default gen_random_uuid()::text,
  nome text not null,
  codigo text not null unique,
  categoria text not null default '',
  local text not null default '',
  criado_em timestamptz not null default now()
);

create table if not exists public.mecanicos (
  id text primary key default gen_random_uuid()::text,
  nome text not null,
  matricula text not null unique,
  setor text not null default '',
  criado_em timestamptz not null default now()
);

create table if not exists public.movimentacoes (
  id text primary key default gen_random_uuid()::text,
  ferramenta_id text not null references public.ferramentas (id) on delete cascade,
  mecanico_id text not null references public.mecanicos (id) on delete restrict,
  saida timestamptz not null default now(),
  devolucao timestamptz,
  observacao_saida text not null default '',
  observacao_devolucao text not null default '',
  criado_em timestamptz not null default now()
);

create index if not exists movimentacoes_saida_idx
  on public.movimentacoes (saida desc);

-- Garante no banco que uma ferramenta não sai duas vezes sem devolução.
create unique index if not exists movimentacoes_uma_aberta_por_ferramenta
  on public.movimentacoes (ferramenta_id)
  where devolucao is null;

create or replace function public.registrar_saida(
  p_ferramenta_id text,
  p_mecanico_id text,
  p_observacao text default ''
)
returns setof public.movimentacoes
language plpgsql
set search_path to public
as $$
declare
  nova public.movimentacoes;
begin
  if not exists (select 1 from public.ferramentas where id = p_ferramenta_id) then
    raise exception 'Ferramenta não encontrada.';
  end if;
  if not exists (select 1 from public.mecanicos where id = p_mecanico_id) then
    raise exception 'Mecânico não encontrado.';
  end if;
  if exists (
    select 1 from public.movimentacoes
    where ferramenta_id = p_ferramenta_id and devolucao is null
  ) then
    raise exception 'Esta ferramenta já está em uso. Registre a devolução antes de uma nova saída.';
  end if;

  insert into public.movimentacoes (id, ferramenta_id, mecanico_id, saida, observacao_saida)
  values (gen_random_uuid()::text, p_ferramenta_id, p_mecanico_id, now(), coalesce(p_observacao, ''))
  returning * into nova;

  return next nova;
end;
$$;

create or replace function public.registrar_devolucao(
  p_movimentacao_id text,
  p_observacao text default ''
)
returns setof public.movimentacoes
language plpgsql
set search_path to public
as $$
declare
  devolvida public.movimentacoes;
begin
  update public.movimentacoes
     set devolucao = now(),
         observacao_devolucao = coalesce(p_observacao, '')
   where id = p_movimentacao_id
     and devolucao is null
  returning * into devolvida;

  if devolvida is null then
    raise exception 'Esta saída já foi devolvida ou não existe.';
  end if;

  return next devolvida;
end;
$$;

-- A oficina ainda não tem login: as tabelas ficam liberadas para a chave pública.
alter table public.ferramentas enable row level security;
alter table public.mecanicos enable row level security;
alter table public.movimentacoes enable row level security;

drop policy if exists ferramentas_acesso_oficina on public.ferramentas;
create policy ferramentas_acesso_oficina on public.ferramentas
  for all to anon, authenticated using (true) with check (true);

drop policy if exists mecanicos_acesso_oficina on public.mecanicos;
create policy mecanicos_acesso_oficina on public.mecanicos
  for all to anon, authenticated using (true) with check (true);

drop policy if exists movimentacoes_acesso_oficina on public.movimentacoes;
create policy movimentacoes_acesso_oficina on public.movimentacoes
  for all to anon, authenticated using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete
  on public.ferramentas, public.mecanicos, public.movimentacoes
  to anon, authenticated;
grant execute on function public.registrar_saida(text, text, text) to anon, authenticated;
grant execute on function public.registrar_devolucao(text, text) to anon, authenticated;
