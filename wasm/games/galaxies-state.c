/* State exporter for Galaxies. See wasm/hsjson.h. */
#include "galaxies.c"
#include "hsjson.h"

/*
 * Coordinates: upstream works on a doubled grid of sx = 2w+1 by sy = 2h+1
 * spaces. Cell (x, y) is space (2x+1, 2y+1); edges and vertices sit
 * between. Dots and arrows use these doubled coordinates.
 *
 * w, h, completed, usedSolve.
 * dots: [x2, y2, black] per dot, in doubled coordinates.
 * vEdges: (w+1)*h, index y*(w+1)+x, the edge on the left of cell (x, y).
 * hEdges: w*(h+1), index y*w+x, the edge above cell (x, y).
 *   Edge bits: 1 set, 2 blocked (a dot lies on it, so it cannot be set).
 * owner: w*h, the dot index of the valid region holding the cell, or -1.
 *   A valid region is closed, symmetric about its one dot, with no inner
 *   edges (upstream's check_complete). Upstream paints these.
 * arrow: w*h, the dot index the cell's arrow marker points at, or -1.
 *   Cells in a valid region never show an arrow (upstream hides them).
 * hint: the move for upstream's H key (obvious deductions), or "" when
 *   it would change nothing (upstream's hint always lists the squares
 *   under dots, which execute_move then ignores).
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    const game_state *state = s; /* for upstream macros */
    int w = s->w, h = s->h, sx = s->sx, x, y, i, n;
    int *dotidx = snewn(s->sx * s->sy, int);
    int *colours = snewn(w * h, int);
    int *minx = snewn(w * h, int), *miny = snewn(w * h, int);
    int *maxx = snewn(w * h, int), *maxy = snewn(w * h, int);
    DSF *dsf = dsf_new(w * h);
    game_state *tmp;
    char *hint;
    struct js j;

    (void)opts;
    for (i = 0; i < s->sx * s->sy; i++) dotidx[i] = -1;
    n = 0;
    for (y = 0; y < s->sy; y++)
        for (x = 0; x < sx; x++)
            if (SPACE(s, x, y).flags & F_DOT) dotidx[y * sx + x] = n++;

    check_complete(s, dsf, colours);
    for (i = 0; i < w * h; i++) { minx[i] = miny[i] = w + h; maxx[i] = maxy[i] = -1; }
    for (y = 0; y < h; y++)
        for (x = 0; x < w; x++) {
            i = dsf_canonify(dsf, y * w + x);
            if (x < minx[i]) minx[i] = x;
            if (x > maxx[i]) maxx[i] = x;
            if (y < miny[i]) miny[i] = y;
            if (y > maxy[i]) maxy[i] = y;
        }

    tmp = dup_game(s);
    solver_obvious(tmp);
    hint = diff_game(s, tmp, false, -1);
    free_game(tmp);
    if (hint && *hint) {
        game_state *after = execute_move(s, hint);
        char *change = after ? diff_game(s, after, false, -1) : NULL;
        if (!change || !*change) hint[0] = '\0';
        sfree(change);
        if (after) free_game(after);
    }

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "usedSolve", s->used_solve);
    js_key(&j, "dots"); js_arr(&j);
    for (y = 0; y < s->sy; y++)
        for (x = 0; x < sx; x++)
            if (SPACE(s, x, y).flags & F_DOT) {
                js_arr(&j);
                js_ival(&j, x); js_ival(&j, y);
                js_ival(&j, (SPACE(s, x, y).flags & F_DOT_BLACK) ? 1 : 0);
                js_end_arr(&j);
            }
    js_end_arr(&j);

    js_key(&j, "vEdges"); js_arr(&j);
    for (y = 0; y < h; y++)
        for (x = 0; x <= w; x++) {
            int ex = 2 * x, ey = 2 * y + 1;
            int v = (SPACE(s, ex, ey).flags & F_EDGE_SET) ? 1 : 0;
            if (INUI(s, ex, ey) && !edge_placement_legal(s, ex, ey)) v |= 2;
            js_ival(&j, v);
        }
    js_end_arr(&j);
    js_key(&j, "hEdges"); js_arr(&j);
    for (y = 0; y <= h; y++)
        for (x = 0; x < w; x++) {
            int ex = 2 * x + 1, ey = 2 * y;
            int v = (SPACE(s, ex, ey).flags & F_EDGE_SET) ? 1 : 0;
            if (INUI(s, ex, ey) && !edge_placement_legal(s, ex, ey)) v |= 2;
            js_ival(&j, v);
        }
    js_end_arr(&j);

    js_key(&j, "owner"); js_arr(&j);
    for (i = 0; i < w * h; i++) {
        int r = dsf_canonify(dsf, i);
        int cx = minx[r] + maxx[r] + 1, cy = miny[r] + maxy[r] + 1;
        js_ival(&j, colours[i] ? dotidx[cy * sx + cx] : -1);
    }
    js_end_arr(&j);

    js_key(&j, "arrow"); js_arr(&j);
    for (y = 0; y < h; y++)
        for (x = 0; x < w; x++) {
            space *sp = &SPACE(s, 2 * x + 1, 2 * y + 1);
            int v = -1;
            if ((sp->flags & F_TILE_ASSOC) && !colours[y * w + x] &&
                (sp->dotx != 2 * x + 1 || sp->doty != 2 * y + 1))
                v = dotidx[sp->doty * sx + sp->dotx];
            js_ival(&j, v);
        }
    js_end_arr(&j);
    js_str(&j, "hint", hint ? hint : "");
    js_end_obj(&j);

    sfree(hint);
    dsf_free(dsf);
    sfree(minx); sfree(miny); sfree(maxx); sfree(maxy);
    sfree(colours);
    sfree(dotidx);
    return js_done(&j);
}
