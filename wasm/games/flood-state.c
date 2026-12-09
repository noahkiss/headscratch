/* State exporter for Flood. See wasm/hsjson.h. */
#include "flood.c"
#include "hsjson.h"

/*
 * w, h, nColours: the grid. moves, moveLimit: moves made and allowed.
 * complete: the grid is one colour. cheated: Solve was used.
 * grid: per cell (y * w + x), its colour 0..nColours-1.
 * region: 1 where a cell belongs to the flooded area grown from the top
 *   left corner.
 * Solve does not change the grid: upstream stores a solution path and
 *   shows the next step. While one is active:
 *   solnNext: the colour of the next step, else -1.
 *   solnLeft: steps left on the path.
 *   solnCells: 1 where a cell would join the flood on the next step
 *     (upstream's SOLNNEXT highlight).
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->w, h = s->h, wh = w * h, i;
    char *grid = snewn(wh, char);
    int *queue = snewn(wh, int);
    int solnmove = -1;
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_int(&j, "nColours", s->colours);
    js_int(&j, "moves", s->moves);
    js_int(&j, "moveLimit", s->movelimit);
    js_bool(&j, "complete", s->complete);
    js_bool(&j, "cheated", s->cheated);
    js_iarr(&j, "grid", s->grid, wh);

    memcpy(grid, s->grid, wh);
    fill(w, h, grid, FILLX, FILLY, s->colours, queue);
    js_key(&j, "region"); js_arr(&j);
    for (i = 0; i < wh; i++) js_ival(&j, grid[i] == s->colours);
    js_end_arr(&j);

    if (s->soln && s->solnpos < s->soln->nmoves) {
        /* As game_redraw: enact the step, flood a dummy colour, and keep
         * the cells of the step's colour that were not flooded before. */
        solnmove = s->soln->moves[s->solnpos];
        memcpy(grid, s->grid, wh);
        fill(w, h, grid, FILLX, FILLY, solnmove, queue);
        fill(w, h, grid, FILLX, FILLY, s->colours, queue);
        js_key(&j, "solnCells"); js_arr(&j);
        for (i = 0; i < wh; i++)
            js_ival(&j, grid[i] == s->colours && s->grid[i] == solnmove);
        js_end_arr(&j);
        js_int(&j, "solnLeft", s->soln->nmoves - s->solnpos);
    }
    js_int(&j, "solnNext", solnmove);

    js_end_obj(&j);
    sfree(grid);
    sfree(queue);
    return js_done(&j);
}
