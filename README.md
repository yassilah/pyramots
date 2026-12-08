# Pyramots

Jeu de syllabes en pyramide : chaque case est reliée aux deux cases du dessous, et chaque lien, lu de haut en bas, doit former un mot. Les pyramides (3, 4 ou 5 paliers) sont générées dans le navigateur, et toute solution dont les liens forment des mots est acceptée.

```bash
pnpm install
pnpm dev
```

## Dictionnaire

`src/lexicon.json` est dérivé de [Lexique 3.83](http://www.lexique.org) (Boris New & Christophe Pallier), distribué sous licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) ; ce fichier est partagé sous la même licence. Pour le régénérer :

```bash
pnpm lexicon path/to/Lexique383.tsv
```
