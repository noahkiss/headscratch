/* State exporter for Netslide. See wasm/hsjson.h. */
#include "netslide.c"
#include "hsjson.h"

/*
 * tiles: link directions per tile (R=1 U=2 L=4 D=8).
 * barriers: per-tile barrier directions, same bits.
 * active: 1 where the tile connects to the source at (cx, cy).
 * cx, cy: the source; its row and column never slide.
 * moveCount, moveTarget: moves so far and the generator's target.
 * completed: the move count at completion, or 0.
 * lastRow / lastCol: the row or column the last move slid (-1 if none),
 *   lastDir its direction (the move's d).
 * Moves: "R<row>,<d>" slides a row, "C<col>,<d>" a column; d = +1 moves
 *   the tiles left (or up), d = -1 right (or down).
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->width, h = s->height, i;
    unsigned char *active = compute_active(s, -1, -1);
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "wrapping", s->wrapping);
    js_int(&j, "cx", s->cx);
    js_int(&j, "cy", s->cy);
    js_key(&j, "tiles"); js_arr(&j);
    for (i = 0; i < w*h; i++) js_ival(&j, s->tiles[i] & 0x0F);
    js_end_arr(&j);
    js_key(&j, "barriers"); js_arr(&j);
    for (i = 0; i < w*h; i++) js_ival(&j, s->barriers[i] & 0x0F);
    js_end_arr(&j);
    js_key(&j, "active"); js_arr(&j);
    for (i = 0; i < w*h; i++) js_ival(&j, active[i] ? 1 : 0);
    js_end_arr(&j);
    js_int(&j, "moveCount", s->move_count);
    js_int(&j, "moveTarget", s->movetarget);
    js_int(&j, "completed", s->completed);
    js_bool(&j, "usedSolve", s->used_solve);
    js_int(&j, "lastRow", s->last_move_row);
    js_int(&j, "lastCol", s->last_move_col);
    js_int(&j, "lastDir", s->last_move_dir);
    js_end_obj(&j);
    sfree(active);
    (void)opts;
    return js_done(&j);
}
