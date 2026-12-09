/* State exporter for Unequal. See wasm/hsjson.h. */
#include "unequal.c"
#include "hsjson.h"

/*
 * order: side of the grid; digits run 1..order.
 * adjacent: false for the greater-than mode, true for the adjacent mode.
 * grid: per-cell digit, 0 when empty. immutable: 1 for given digits.
 * pencil: per-cell bitmask of pencil marks, bit n for digit n.
 * Per-cell direction bitmasks, bits up=1, right=2, down=4, left=8:
 *   adj: the clues on this cell's sides. Greater-than mode: this cell is
 *     greater than that neighbour. Adjacent mode: the two differ by one.
 *   errDir: those clues (or, in adjacent mode, missing bars) that the
 *     digits break.
 *   spent: those clues the player has ticked off ("F" moves).
 * errors: per cell, 1 when the digit repeats in its row or column.
 * Errors come from upstream's check_complete, run on a copy of the state.
 * completed, cheated: upstream's flags.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int o = s->order, a = o * o, i, n;
    game_state *c = dup_game(s);
    struct js j;

    check_complete(c->nums, c, true);

    js_init(&j);
    js_obj(&j);
    js_int(&j, "order", o);
    js_bool(&j, "adjacent", s->mode == MODE_ADJACENT);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_iarr(&j, "grid", s->nums, a);
    js_key(&j, "immutable"); js_arr(&j);
    for (i = 0; i < a; i++) js_ival(&j, (c->flags[i] & F_IMMUTABLE) ? 1 : 0);
    js_end_arr(&j);
    js_key(&j, "pencil"); js_arr(&j);
    for (i = 0; i < a; i++) {
        long m = 0;
        for (n = 0; n < o; n++)
            if (HINT(s, i % o, i / o, n)) m |= 1L << (n+1);
        js_ival(&j, m);
    }
    js_end_arr(&j);
    js_key(&j, "adj"); js_arr(&j);
    for (i = 0; i < a; i++) js_ival(&j, (c->flags[i] / F_ADJ_UP) & 15);
    js_end_arr(&j);
    js_key(&j, "errDir"); js_arr(&j);
    for (i = 0; i < a; i++) js_ival(&j, (c->flags[i] / F_ERROR_UP) & 15);
    js_end_arr(&j);
    js_key(&j, "spent"); js_arr(&j);
    for (i = 0; i < a; i++) js_ival(&j, (c->flags[i] / F_SPENT_UP) & 15);
    js_end_arr(&j);
    js_key(&j, "errors"); js_arr(&j);
    for (i = 0; i < a; i++) js_ival(&j, (c->flags[i] & F_ERROR) ? 1 : 0);
    js_end_arr(&j);
    js_end_obj(&j);

    free_game(c);
    return js_done(&j);
}
