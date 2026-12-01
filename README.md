# Trace

Walk a route through a maze. Then the maze rotates, and you have to retrace your steps using landmarks and patterns inspired by grid cells. Trace is a small browser game about how we find our bearings when our surroundings shift.

[Play Trace](https://swacziarg.github.io/trace-grid-memory/)

## Run locally

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://localhost:8765. No installation, accounts, or external services required.

## Play

1. Use arrow keys or WASD to explore a route through the black wall islands to G. The 16 × 16 board offers many possible routes.
2. Unvisited tiles hide their neuron patterns. Walking onto a tile reveals its numbered color segments permanently. Hover to enlarge discovered patterns. Walls and landmarks A, B, and C are always visible.
3. In round two, the entire arrangement rotates by 90°, 180°, or 270° relative to the fixed screen compass. Walls, landmarks, the route, and all firing fields undergo the same rigid transformation. All neuron patterns are visible in this round.
4. Compare the original landmark reference with their new positions to reorient. Follow the rotated version of your exact route, including backtracking.
5. Guided mode previews the next three patterns; Memory mode hides them. No tile is marked as the answer. Use landmarks and remembered turns when patterns remain ambiguous. Incorrect steps count as lava mistakes and leave you in place.

## What the model does—and does not—show

Each simulated neuron has compact fields centered on a triangular lattice, with six equally distant nearest neighbors. Cells have different spatial phases and scales. These deterministic tuning functions and hard field boundaries are illustrative simplifications, not recorded spike data.

In round two, activity at a position is evaluated at the inverse-rotated original coordinate. No individual tile is relabeled, no arbitrary route is generated, and no special-case neuron values are inserted. The transformation preserves every lattice's spacing and internal geometry. Rotating the arena and landmarks together makes this an idealized illustration of coordinated spatial realignment relative to a fixed external frame, not a model of cue conflict, neural learning, attractor dynamics, or path integration.

Ordinary program state stores the route and supplies clues. The neurons do not learn or remember the sequence. The game is not evidence for a Language of Thought and does not establish how the brain implements navigation.

Scientific background:
- [Hafting et al. (2005), Microstructure of a spatial map in the entorhinal cortex](https://www.nature.com/articles/nature03721)
- [Fyhn et al. (2007), Hippocampal remapping and grid realignment in entorhinal cortex](https://www.nature.com/articles/nature05601)
- [Dong & Fiete (2024), Grid Cells in Cognition: Mechanisms and Function](https://www.annualreviews.org/content/journals/10.1146/annurev-neuro-101323-112047)
