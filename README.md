# Trace — pattern transfer

A desktop browser game on a 16 × 16 board, with 16 colored and numbered synthetic neurons.

## Run

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://localhost:8765. No installation, accounts, or external services required.

## Play

1. Use arrow keys or WASD to make a route through the black wall islands to G.
2. The first board hides unvisited patterns. Stepping onto a tile reveals it permanently. Each revealed tile is subdivided into the colors and numbers of neurons active there. Hover for an enlarged view. Unvisited tiles remain blank even on hover; a revealed white tile means no active neuron.
3. Start transfer: a fully revealed new board has different walls and a different route. Your original sequence of activity patterns is preserved along that new route.
4. Follow the next-pattern clue to a neighboring tile. A wrong move flashes as lava and leaves you in place.
5. Guided mode resolves visually identical neighboring patterns with an outline only when needed. Memory mode hides clues.

Backtracking in exploration remains part of the recorded sequence. Routes longer than 48 moves continue across successive transfer boards without dropping any steps.

## What this illustrates

Exploration uses compact spatial firing fields on triangular lattices (six nearest neighbors), with different phases and scales for the 16 neurons. Field boundaries and rates are illustrative simplifications.

Transfer deliberately assigns the recorded patterns to different positions. This is a game operation, not an empirical model of biological grid remapping: the transferred maps need not retain hexagonal structure. The code stores the sequence and validates moves; the simulated neurons do not learn or remember the route themselves.
