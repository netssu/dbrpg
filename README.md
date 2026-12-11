# DB RPG v5 · Ferramentas da mesa

Site estático (HTML + CSS + JavaScript puro, sem build) com toda a matemática do **Livro de Regras v5.0**.

| Página | O que faz |
|---|---|
| `index.html` | Início e fórmulas principais |
| `ficha.html` | Assistente compacto para a ficha de papel: raça, atributos e melhorias com TP → BP, PB, Dano, Defesa, marcas, bloco de combate e custos de Ki (com impressão e "copiar") |
| `majin.html` | Calculadora de absorção Majin: absorção temporária, slots, TP, Essências |
| `calculadora.html` | PB/BP, dano por acerto, vantagem de poder, técnicas, formas, encontros, TP e testes |
| `mestre.html` | Inimigos importados em JSON, PV/Ki/Fôlego e dano calculado na hora |
| `estamina.html` | Helper de Fôlego do jogador, com botão de reset |
| `tokens.html` | Tokens de papel: várias imagens → PDF A4 com 12 moldes por folha (frente colorida, verso em silhueta preta) |

Tudo fica salvo no `localStorage` do navegador. As fichas podem ser exportadas e importadas em JSON.
As regras e tabelas ficam em `js/rules.js`.

## Publicar no GitHub Pages

1. Crie um repositório no GitHub e envie estes arquivos para a branch `main` (a raiz do repositório deve ter o `index.html`).
2. No repositório: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. Depois de um ou dois minutos o site fica em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

O arquivo `.nojekyll` evita que o GitHub processe o site com Jekyll.

## Formato do JSON de inimigos

Veja `exemplos/inimigos-exemplo.json` (ou o botão "Baixar modelo" no painel do mestre).

```json
{
  "nome": "Soldado",
  "pv": 240, "for": 40, "res": 40, "ki": 40,
  "capanga": false,
  "formas": [{ "id": "ssj1", "estagio": "Controlada" }],
  "kaioken": "x2",
  "tecnicas": [{ "nome": "Kamehameha", "categoria": "poderosa", "formato": "feixe", "propriedades": [] }]
}
```

- Em vez dos atributos, dá para mandar só `pb` ou `bp` (vira um NPC pronto: FOR = RES = KI = 2 × PB, PV = 12 × PB).
- `dano`, `defesa`, `pvMax` e `marcas` forçam esses valores.
- `quantidade` cria vários iguais.
- Formas personalizadas: `{ "nome": "Forma X", "dano": 3, "defesa": 3, "corpo": 3, "bp": 60, "ativar": 5, "manter": 3 }`.
- A ficha exportada da página Ficha também pode ser importada como inimigo.
