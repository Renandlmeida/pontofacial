# Prompt Pro Lovable — Repaginação Completa do PontoFacial

Quero repaginar **TODO o site** do sistema de ponto biométrico PontoFacial. O objetivo é deixar visualmente mais moderno, profissional e coeso em todas as telas, mantendo a funcionalidade existente.

## Contexto
- Sistema de ponto com reconhecimento facial (Vue 3 + Vite + Tailwind CSS)
- Usado por empresas para controle de jornada de trabalho
- Tem modo demo (dados locais) e modo produção (API real)
- Público: gestores de RH, TI e funcionários operacionais

## Telas do Sistema (7 páginas)

### 1. Login (`/login`)
- Tela de autenticação com 2 abas: Administrador (email/senha) e Funcionário (CPF/senha)
- Card centralizado com logo e branding
- Design atual: dark mode, card escuro, inputs minimalistas

### 2. Terminal de Ponto (`/`)
- Tela principal de uso diário (modo kiosk/toque)
- Câmera grande com overlay de detecção facial
- Relógio em tempo real
- Botões grandes de Entrada/Saída
- Alternativa por código funcional
- Desafio de vivacidade (piscar/virar/sorrir) com instruções visuais
- HUD com status da câmera e IA

### 3. Cadastro de Profissional (`/cadastro`)
- Formulário com nome, CPF, cargo, código
- Captura de foto facial pela câmera
- Preview da foto capturada
- Validação de CPF em tempo real

### 4. Funcionários (`/funcionarios`)
- Lista/grid de funcionários cadastrados
- Busca e filtros
- Ações: editar, excluir, ver detalhes
- Status de biometria facial (cadastrada/não cadastrada)

### 5. Relatórios (`/relatorios`)
- Filtro por período (data início/fim)
- Cards de resumo (total de registros, horas trabalhadas, etc.)
- Tabela de registros com tipo (entrada/saída) e método (facial/código)
- Exportação (se houver)

### 6. Dashboard (`/dashboard`)
- Gráficos de horas trabalhadas por dia/semana/mês
- Estatísticas gerais (presença, faltas, horas extras)
- Cards de KPIs (total de funcionários, registros hoje, etc.)
- Gráficos de linha/barra (Chart.js ou similar)

### 7. Painel Admin (`/admin`)
- KPIs: Registros hoje, Colaboradores, Com biometria facial, Última marcação
- Tabela "Registros de Hoje" com busca
- Tabela "Profissionais Cadastrados" com busca e ações
- Modais de confirmação

## O que quero melhorar

### Visual Geral
- **Paleta de cores**: manter dark mode mas refinar — menos saturado, mais profissional
- **Tipografia**: hierarquia clara, títulos maiores, corpo mais legível
- **Espaçamento**: padding/margin consistentes, grid system bem definido
- **Sombras e bordas**: sutis, não exageradas
- **Ícones**: consistentes, outline style, tamanho padronizado

### Componentes
- **Cards/KPIs**: valores grandes, cores por status, ícones expressivos
- **Tabelas**: hover states, ordenação, paginação, empty states melhores
- **Botões**: tamanhos consistentes, estados hover/active/disabled claros
- **Forms**: labels flutuantes ou acima, feedback de validação visual
- **Modais**: backdrop blur, animações suaves, foco acessível

### Telas Específicas
- **Login**: mais acolhedor, talvez ilustração ou gradiente sutil
- **Terminal de Ponto**: foco na câmera, HUD mais discreto, feedback visual de detecção
- **Dashboard**: gráficos mais limpos, cores consistentes com a paleta
- **Tabelas**: densidade adequada, zebra striping ou hover alternativo

### Responsividade
- Desktop: layout completo com sidebar (se houver)
- Tablet: grids adaptativos
- Mobile: empilhamento, touch targets maiores

## Referências de Estilo
- **Linear.app**: dashboard limpo, minimalista, KPIs elegantes
- **Vercel Dashboard**: tabelas profissionais, badges sutis
- **Notion**: cards com hover, tipografia limpa
- **Stripe Dashboard**: dados financeiros, gráficos claros

## Restrições
- Manter TODA a funcionalidade existente (CRUD, filtros, autenticação, câmera)
- Dark mode consistente em todas as telas
- Acessibilidade: contraste, focus states, aria-labels
- Performance: não pesar com animações excessivas
- Português brasileiro em todos os textos

## Entregável
Gera um preview visual de **TODAS as 7 telas** mostrando a repaginação proposta. Pode ser em formato de mockup, Figma-style ou HTML/CSS se preferir.

Se precisar de mais contexto de alguma tela específica, posso fornecer o código-fonte ou screenshots.
