/* State exporter for Solo. See wasm/hsjson.h. */
#include "solo.c"
#include "hsjson.h"

/*
 * cr: side of the grid (and the number of symbols).
 * c, r: block width and height for a regular grid (r is 1 for jigsaw).
 * xtype: the two main diagonals must hold every digit too.
 * killer: the puzzle has cages (cage, cageSum).
 * grid: per-cell digit, 0 when empty. immutable: 1 for given clues.
 * pencil: per-cell bitmask of pencil marks, bit n for digit n.
 * block: per-cell block index (jigsaw blocks are irregular).
 * cage: per-cell Killer cage index; cageSum: the cage's sum on the one
 *   cell upstream writes it in, else 0. Both absent unless killer.
 * errors: per-cell bits, as upstream's game_redraw marks them:
 *   1 the digit repeats in its row, column, block, diagonal or cage;
 *   2 the cell's Killer cage is full and adds up wrong.
 * completed, cheated: upstream's flags.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int cr = s->cr, a = cr * cr, i, x, y, n;
    int nregions = 3 * cr + 2 + (s->kblocks ? s->kblocks->nr_blocks : 0);
    int *seen = snewn(cr * nregions, int);
    int *errors = snewn(a, int);
    struct js j;

    /* The duplicate counts from game_redraw (its entered_items). */
    for (i = 0; i < cr * nregions; i++) seen[i] = 0;
    for (x = 0; x < cr; x++)
        for (y = 0; y < cr; y++) {
            digit d = s->grid[y*cr+x];
            if (!d) continue;
            seen[x*cr+d-1]++;
            seen[(y+cr)*cr+d-1]++;
            seen[(s->blocks->whichblock[y*cr+x]+2*cr)*cr+d-1]++;
            if (s->xtype) {
                if (ondiag0(y*cr+x)) seen[(3*cr)*cr+d-1]++;
                if (ondiag1(y*cr+x)) seen[(3*cr+1)*cr+d-1]++;
            }
            if (s->kblocks)
                seen[(s->kblocks->whichblock[y*cr+x]+3*cr+2)*cr+d-1]++;
        }
    for (x = 0; x < cr; x++)
        for (y = 0; y < cr; y++) {
            digit d = s->grid[y*cr+x];
            int e = 0;
            if (d && (seen[x*cr+d-1] > 1 ||
                      seen[(y+cr)*cr+d-1] > 1 ||
                      seen[(s->blocks->whichblock[y*cr+x]+2*cr)*cr+d-1] > 1 ||
                      (s->xtype && ((ondiag0(y*cr+x) && seen[(3*cr)*cr+d-1] > 1) ||
                                    (ondiag1(y*cr+x) && seen[(3*cr+1)*cr+d-1] > 1))) ||
                      (s->kblocks &&
                       seen[(s->kblocks->whichblock[y*cr+x]+3*cr+2)*cr+d-1] > 1)))
                e |= 1;
            if (d && s->kblocks &&
                check_killer_cage_sum(s->kblocks, s->kgrid, s->grid,
                                      s->kblocks->whichblock[y*cr+x]) == 0)
                e |= 2;
            errors[y*cr+x] = e;
        }

    js_init(&j);
    js_obj(&j);
    js_int(&j, "cr", cr);
    js_int(&j, "c", s->blocks->c);
    js_int(&j, "r", s->blocks->r);
    js_bool(&j, "xtype", s->xtype);
    js_bool(&j, "killer", s->killer);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_iarr(&j, "grid", s->grid, a);
    js_key(&j, "immutable"); js_arr(&j);
    for (i = 0; i < a; i++) js_ival(&j, s->immutable[i] ? 1 : 0);
    js_end_arr(&j);
    js_key(&j, "pencil"); js_arr(&j);
    for (i = 0; i < a; i++) {
        long m = 0;
        for (n = 0; n < cr; n++)
            if (s->pencil[i*cr+n]) m |= 1L << (n+1);
        js_ival(&j, m);
    }
    js_end_arr(&j);
    js_iarr(&j, "block", s->blocks->whichblock, a);
    if (s->kblocks) {
        js_iarr(&j, "cage", s->kblocks->whichblock, a);
        js_iarr(&j, "cageSum", s->kgrid, a);
    }
    js_iarr(&j, "errors", errors, a);
    js_end_obj(&j);

    sfree(seen);
    sfree(errors);
    return js_done(&j);
}
