/* State exporter for Magnets. See wasm/hsjson.h. */
#include "magnets.c"
#include "hsjson.h"

/* A clue's look, from upstream's get_count_color: 0 plain, 1 error, 2 ticked off. */
static int hs_clue_look(const game_state *s, int rowcol, int which, int i)
{
    int target = rowcol == COLUMN ? s->common->colcount[i * 3 + which]
                                  : s->common->rowcount[i * 3 + which];
    int c;
    if (target < 0) return 0;
    c = get_count_color(s, rowcol, which, i, target);
    return c == COL_ERROR ? 1 : c == COL_DONE ? 2 : 0;
}

/*
 * w, h, completed, solved (Solve was used).
 * partner: w*h, the other cell of the cell's domino, or -1 for a blank
 *   cell that holds no domino.
 * cells: w*h, 0 empty or neutral, 1 positive, 2 negative.
 * flags: w*h, upstream's flags: 1 error (touches a like pole), 2 set
 *   (a magnet, or a domino marked neutral), 4 not positive, 8 not
 *   negative, 16 not neutral (the player's "?" mark: must be a magnet).
 * colPlus, colMinus: w, row clues rowPlus, rowMinus: h; -1 when hidden.
 * colPlusLook, colMinusLook, rowPlusLook, rowMinusLook: 0 plain, 1 error
 *   (too many, or too few with no room left), 2 ticked off by the player.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->w, h = s->h, i;
    struct js j;

    (void)opts;
    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "solved", s->solved);
    js_key(&j, "partner"); js_arr(&j);
    for (i = 0; i < s->wh; i++) js_ival(&j, s->common->dominoes[i] == i ? -1 : s->common->dominoes[i]);
    js_end_arr(&j);
    js_iarr(&j, "cells", s->grid, s->wh);
    js_key(&j, "flags"); js_arr(&j);
    for (i = 0; i < s->wh; i++) js_ival(&j, s->flags[i] & 31);
    js_end_arr(&j);
    js_key(&j, "colPlus"); js_arr(&j);
    for (i = 0; i < w; i++) js_ival(&j, s->common->colcount[i * 3 + POSITIVE]);
    js_end_arr(&j);
    js_key(&j, "colMinus"); js_arr(&j);
    for (i = 0; i < w; i++) js_ival(&j, s->common->colcount[i * 3 + NEGATIVE]);
    js_end_arr(&j);
    js_key(&j, "rowPlus"); js_arr(&j);
    for (i = 0; i < h; i++) js_ival(&j, s->common->rowcount[i * 3 + POSITIVE]);
    js_end_arr(&j);
    js_key(&j, "rowMinus"); js_arr(&j);
    for (i = 0; i < h; i++) js_ival(&j, s->common->rowcount[i * 3 + NEGATIVE]);
    js_end_arr(&j);
    js_key(&j, "colPlusLook"); js_arr(&j);
    for (i = 0; i < w; i++) js_ival(&j, hs_clue_look(s, COLUMN, POSITIVE, i));
    js_end_arr(&j);
    js_key(&j, "colMinusLook"); js_arr(&j);
    for (i = 0; i < w; i++) js_ival(&j, hs_clue_look(s, COLUMN, NEGATIVE, i));
    js_end_arr(&j);
    js_key(&j, "rowPlusLook"); js_arr(&j);
    for (i = 0; i < h; i++) js_ival(&j, hs_clue_look(s, ROW, POSITIVE, i));
    js_end_arr(&j);
    js_key(&j, "rowMinusLook"); js_arr(&j);
    for (i = 0; i < h; i++) js_ival(&j, hs_clue_look(s, ROW, NEGATIVE, i));
    js_end_arr(&j);
    js_end_obj(&j);
    return js_done(&j);
}
