/* State exporter for Keen. See wasm/hsjson.h. */
#include "keen.c"
#include "hsjson.h"

/*
 * w: side of the grid; digits run 1..w.
 * grid: per-cell digit, 0 when empty. immutable: all 0 (Keen has no givens).
 * pencil: per-cell bitmask of pencil marks, bit n for digit n.
 * cage: per-cell cage id (the cage's first cell, as upstream's dsf_minimal).
 * clue: per-cell clue text, on the cage's first cell only, else "". The
 *   operator is left off for one-cell cages and multiplication-only
 *   puzzles, as upstream draws it.
 * errors: per-cell bits from upstream's check_errors:
 *   1 the digit repeats in its row or column;
 *   2 the cage is full and misses its clue (on the cage's first cell).
 * multOnly, completed, cheated: upstream's flags.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->par.w, a = w * w, i;
    long *errors = snewn(a, long);
    struct js j;
    char buf[32];

    check_errors(s, errors);

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_bool(&j, "multOnly", s->par.multiplication_only);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_iarr(&j, "grid", s->grid, a);
    js_key(&j, "immutable"); js_arr(&j);
    for (i = 0; i < a; i++) js_ival(&j, 0);
    js_end_arr(&j);
    js_iarr(&j, "pencil", s->pencil, a);
    js_key(&j, "cage"); js_arr(&j);
    for (i = 0; i < a; i++) js_ival(&j, dsf_minimal(s->clues->dsf, i));
    js_end_arr(&j);
    js_key(&j, "clue"); js_arr(&j);
    for (i = 0; i < a; i++) {
        unsigned long clue = s->clues->clues[i];
        unsigned long type = clue & CMASK, val = clue & ~CMASK;
        if (dsf_minimal(s->clues->dsf, i) != i || clue == C_NO_CLUE) {
            js_strval(&j, "");
            continue;
        }
        sprintf(buf, "%lu%s", val,
                (dsf_size(s->clues->dsf, i) == 1 || s->par.multiplication_only ? "" :
                 type == C_ADD ? "+" :
                 type == C_SUB ? "\xE2\x88\x92" :
                 type == C_MUL ? "\xC3\x97" : "\xC3\xB7"));
        js_strval(&j, buf);
    }
    js_end_arr(&j);
    js_key(&j, "errors"); js_arr(&j);
    for (i = 0; i < a; i++)
        js_ival(&j, ((errors[i] & DF_ERR_LATIN) ? 1 : 0) |
                    ((errors[i] & DF_ERR_CLUE) ? 2 : 0));
    js_end_arr(&j);
    js_end_obj(&j);

    sfree(errors);
    return js_done(&j);
}
