# Forja de Heróis — Builder de ficha para Tormenta20

Builder estático (HTML/CSS/JS puro, sem dependências). Para usar, abra `index.html` no navegador.

## Etapas (na ordem dos builders como o Pathbuilder 2e)
1. **Personagem**: nome, nível (1–20), divindade, livros em uso e modo livre.
2. **Raça**: bônus fixos e livres, herança de suraggel e os 5 passos do duende.
3. **Origem**: origens do livro básico (2 benefícios à escolha), de Heróis de Arton e as regionais do Atlas.
4. **Classe**: 14 classes básicas, Treinador, Frade, Miragem, Místico e Samurai, mais as 14 variantes, com tabela de progressão.
5. **Atributos**: compra de 10 pontos ou valores manuais, com aumentos por nível.
6. **Perícias**: fixas, de classe, por Inteligência e raciais, com totais por nível.
7. **Poderes**: um por nível, com pré-requisitos checados no nível da escolha, e distinções.
8. **Magias**: tipo da classe, círculo máximo, limite de magias conhecidas e CD.
9. **Equipamento**: armas, armaduras, escudos, itens, itens mágicos, Defesa, carga e proficiência.
10. **Ficha**: validação, resumo para imprimir ou salvar em PDF, e exportar/importar em JSON (salva sozinha no navegador).

## Fontes
- `js/data-livros.js` é gerado a partir dos PDFs enviados: Heróis de Arton, Deuses de Arton, Atlas de Arton, DB 199 e DB 204. Os efeitos são **resumos curtos com a página do livro**; o texto integral não foi copiado.
- `js/data-base.js` traz só a estrutura do Livro Básico que os suplementos pressupõem: atributos, perícias, raças, PV/PM, perícias e proficiências das classes, nomes de origens e poderes, e estatísticas de armas e armaduras básicas.

Tormenta20 © Jambô Editora. Ferramenta de fã, sem fins comerciais.
