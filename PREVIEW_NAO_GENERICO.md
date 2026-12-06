# Prompt Pro Lovable — Evitar Visual Genérico de IA

Vocês me geraram um preview do PontoFacial, mas ficou **com cara de IA** — o visual parece ter sido gerado automaticamente (dark mode genérico, cards idênticos, Tailwind defaults). Preciso de algo **mais inovador e autêntico**, ainda profissional.

## O que NÃO quero
- Dark mode padrão com background `#0f1117` e cards `#181b26` (todo mundo usa isso)
- Cards arredondados de 12px ou 16px (fica genérico)
- Gradientes simples (azul/roxo/verde) no background
- Ícones outline genéricos de bibliotecas
- Sombras padrão de CSS
- "Squircle" ou bordas excessivamente arredondadas
- Tipografia padrão (Inter/system fonts sem customização)

## O que QUERO — diretrizes para fugir do padrão

### Paleta e Fundo
- **Background único**: não use gradientes óbvios ou imagens de banco. Pode ser uma cor sólida mais interessante (não preto puro) ou um pattern sutil (linhas, dots, mesh)
- **Cores de acento**: evite o azul padrão `#3b82f6`. Use algo mais único — teal/cyan, amarelo dourado, laranja queimado, ou uma paleta duotone consistente
- **Contraste controlado**: não tudo em cinza médio — use preto absoluto e branco absoluto para hierarquia

### Layout e Estrutura
- **Grid assimétrico**: não precisa ser tudo centralizado em cards iguais. Use layouts em mosaico, ou elementos que quebram o padrão
- **Bordas**: use bordas finas, ou bordas com diferentes espessuras, ou bordas com corner radius assimétrico (ex.: só 2 cantos arredondados)
- **Espaçamento**: use padding mais generoso ou mais apertado — algo que não pareça o padrão 16px/24px

### Tipografia
- **Fonte diferente**: use algo que não seja Inter/system. Sugestões: Space Grotesk, JetBrains Mono (para dados), Outfit, DM Sans, Geist
- **Weights**: use negrito nos títulos e light no corpo — mais contraste de peso
- **Tracking/Letter-spacing**: use mais espaçamento em títulos (uppercase com letter-spacing alto)

### Elementos Visuais
- **Ícones personalizados**: não use Lucide/Feather padrão. Pode usar ícones mais sólidos (filled), ou criar símbolos minimalistas
- **Grafismos**: adicione elementos decorativos sutis — linhas, círculos, retículas — que não interferem mas dão personalidade
- **Divisores**: use linhas verticais, ou divisores com diferente espessura, ou dividir por espaço em vez de linha

### Animações e Microinterações
- **Transições não lineares**: use easings customizados (não ease-in-out padrão)
- **States**: hover com offset, scale não óbvio, ou mudança de cor sutil
- **Loading states**: não use spinner padrão — pode ser skeleton com gradiente animado, ou pulse text, ou algo mais criativo

### Identidade
- **Logo/Braning**: o nome "PontoFacial" pode ter um tratamento visual — talvez separar "Ponto" e "Facial" com diferente cor/weight
- **Botões**: use formas não retangulares — pode ser pill, ou com canto cortado, ou com icon dentro do texto

## Referências de estilos NÃO genéricos
- **Linear.app**: clean mas com detalhes únicos (bordas finas, microinterações)
- **Raycast**: ícones sólidos, paleta monocromática com acento sutil
- **Superhuman**: tipografia forte, muito espaço, preto/branco absoluto
- **Arc Browser**: elementos flutuantes, glassmorphism sutil
- **Vercel Dashboard** (não o site): dados limpos, tabelas com densidade específica

## Importante
- Se usar IA pra gerar, **não aceite o primeiro resultado**. Peça variações, refina a paleta, mude a tipografia.
- Evite copiar referências de "dashboard SaaS genérico".
- O foco é inovação: faça algo que pareça **designer-driven**, não **tool-driven**.

## Entregável
Gere um preview das 7 telas (Login, Ponto, Cadastro, Funcionários, Relatórios, Dashboard, Admin) com essa diretriz. Use o código existente como base, mas repagine completamente o visual para fugir do padrão de IA.
