/* State exporter for Twiddle. See wasm/hsjson.h. */
#include "twiddle.c"
#include "hsjson.h"

/*
 * w, h: grid size. n: the side of the square block that turns.
 * orientable: tiles have an up direction that must end pointing up.
 * tiles: y*w+x -> the tile's number (1-based; in rows-only puzzles, its row).
 * orient: y*w+x -> 0 up, 1 left, 2 down, 3 right (always 0 unless orientable).
 * home: 1 where the tile's number (and orientation) is already right, by
 *   comparison with the sorted grid upstream's Solve would make.
 * lastX, lastY, lastDir: the block corner and direction (+1 anticlockwise,
 *   -1 clockwise) of the last turn, -1 before any.
 * moves: turns made so far. completed: move count at completion, or 0.
 * usedSolve: the grid was replaced by Solve.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int wh = s->w * s->h, i;
    int *sorted = snewn(wh, int);
    struct js j;

    memcpy(sorted, s->grid, wh * sizeof(int));
    qsort(sorted, wh, sizeof(int), compare_integers);

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", s->w);
    js_int(&j, "h", s->h);
    js_int(&j, "n", s->n);
    js_bool(&j, "orientable", s->orientable);
    js_key(&j, "tiles"); js_arr(&j);
    for (i = 0; i < wh; i++) js_ival(&j, s->grid[i] / 4);
    js_end_arr(&j);
    js_key(&j, "orient"); js_arr(&j);
    for (i = 0; i < wh; i++) js_ival(&j, s->grid[i] & 3);
    js_end_arr(&j);
    js_key(&j, "home"); js_arr(&j);
    for (i = 0; i < wh; i++)
        js_ival(&j, (s->grid[i] & ~3) == (sorted[i] & ~3) && !(s->grid[i] & 3));
    js_end_arr(&j);
    js_int(&j, "lastX", s->lastx);
    js_int(&j, "lastY", s->lasty);
    js_int(&j, "lastDir", s->lastr);
    js_int(&j, "moves", s->movecount);
    js_int(&j, "completed", s->completed);
    js_bool(&j, "usedSolve", s->used_solve);
    js_end_obj(&j);

    sfree(sorted);
    return js_done(&j);
}
