# ⚔️ RPG de Valoria

![Arte conceitual do RPG de Valoria](assets/banner.jpg)

*Arte conceitual: a meta visual do projeto. Nem tudo que aparece nela já existe no jogo.*

RPG de navegador com energia, combate por turnos e um reino original. Treine na Academia, cumpra contratos, cace criaturas e apareça nas manchetes de **A Crônica de Valoria**.

## ✨ O que já dá para jogar

- **Quatro Ordens:** Sol, Corvo, Carvalho e Víbora, cada uma com uma vantagem.
- **Ficha de personagem:** Poder, Inteligência, Resistência, Carisma, equipamentos e profissão no nível 5.
- **Caçadas por turnos:** d20, magias, itens, defesa e fuga.
- **Missões, duelos e treino:** contra adversários controlados pelo jogo.
- **Evento do dia e estilos de magia:** Ataque, Defesa e Conjuração.
- **Galeria das Arcadas:** bastões, trajes, mascote e elixires.
- **Passatempos:** Xadrez Arcano e Corrida nos Céus.
- **Sugestões:** formulário que envia por e-mail (precisa ser configurado).

## 🚀 Como rodar

1. Baixe ou clone o repositório.
2. Abra o `index.html` no navegador, ou publique com o GitHub Pages em **Settings → Pages**.

O xadrez precisa de internet, pois usa a biblioteca `chess.js`. O progresso fica salvo no próprio navegador (`localStorage`).

Para receber as sugestões, preencha `FEEDBACK_EMAIL` em `js/feedback.js`. Em repositório público, use o código aleatório do FormSubmit no lugar do e-mail.

## 🛠️ Tecnologias

HTML, CSS e JavaScript puro, sem etapa de build.

```text
index.html
assets/    imagens
css/       style.css, theme.css
js/        data, game, combat, daily, missions, shop, games, xadrez, feedback, ui, theme
```

## 🗺️ Próximos passos

- [ ] Combate por turnos na Arena de Duelos
- [ ] Inventário
- [ ] Contas e banco de dados
- [ ] Guildas, rankings e chat
- [ ] Mapa de Valoria

## 💬 Feedback

O jogo está em fase de testes. Abra uma *issue* ou use a aba **Sugestões**.