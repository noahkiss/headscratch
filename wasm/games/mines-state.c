/* State exporter for Mines. See wasm/hsjson.h and wasm/hsgrid.h. */
#include "mines.c"
#include "hsgrid.h"

/*
 * board: per tile, what the player knows (upstream's values):
 *   0..n open with that many mine neighbours, -1 flagged, -2 unknown,
 *   -3 question mark, 64 mine shown after a loss, 65 the mine that was
 *   hit, 66 a wrong flag.
 * square: true for a square grid, whose moves name "x,y"; other grids
 *   name the tile index.
 * startTile: the first-click tile once the layout exists, else -1.
 * cursor: per-tile neighbour for each arrow key, when the grid has them.
 * opts "nogrid=1" leaves the grid out (it never changes in a game).
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    const struct grid_info *gi = s->grid;
    int i, n = gi->ntiles, flags = 0;
    struct js j;

    for (i = 0; i < n; i++) if (s->board[i] == -1) flags++;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", s->w);
    js_int(&j, "h", s->h);
    js_bool(&j, "square", gi->type == MINES_GRID_SQUARE || gi->type == MINES_GRID_SQUARE_CYCLIC);
    js_bool(&j, "wrapping", IS_CYCLIC(gi->type));
    js_bool(&j, "dead", s->dead);
    js_bool(&j, "won", s->won);
    js_bool(&j, "usedSolve", s->used_solve);
    js_bool(&j, "started", s->layout->mines != NULL);
    js_int(&j, "mines", s->layout->mines ? 0 : s->layout->nmines);
    if (s->layout->mines) {
        int m = 0;
        for (i = 0; i < n; i++) if (s->layout->mines[i]) m++;
        js_int(&j, "mineCount", m);
    } else if (s->layout->nmines_is_proportion) {
        js_int(&j, "mineCount", (n * s->layout->nmines + 50) / 100);
    } else {
        js_int(&j, "mineCount", s->layout->nmines);
    }
    js_int(&j, "flags", flags);
    js_int(&j, "startTile", s->layout->mines ? s->layout->start_tile : -1);
    js_iarr(&j, "board", s->board, n);
    if (gi->has_cursor) {
        js_key(&j, "cursor"); js_obj(&j);
        js_iarr(&j, "right", gi->cursor_right, n);
        js_iarr(&j, "left", gi->cursor_left, n);
        js_iarr(&j, "up", gi->cursor_up, n);
        js_iarr(&j, "down", gi->cursor_down, n);
        js_end_obj(&j);
    }
    if (!js_opt_int(opts, "nogrid", 0)) js_grid(&j, "grid", gi->game_grid);
    js_end_obj(&j);
    return js_done(&j);
}
