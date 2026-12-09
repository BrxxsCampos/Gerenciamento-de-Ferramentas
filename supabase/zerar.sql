-- Apaga todos os dados da oficina para começar do zero.
-- A estrutura (tabelas, índices, funções e permissões) é mantida.
-- Use no SQL Editor do Supabase quando quiser limpar o sistema.
-- ATENÇÃO: não há como desfazer. Confira antes se não há dados reais a perder.

begin;

-- As movimentações primeiro: elas dependem das ferramentas e dos mecânicos.
delete from public.movimentacoes;
delete from public.ferramentas;
delete from public.mecanicos;

commit;
