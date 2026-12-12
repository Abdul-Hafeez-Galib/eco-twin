# Salt model: formulas, assumptions, sources

The farm simulator uses a simplified, transparent salt-balance model from FAO Irrigation and Drainage Paper 29
(the standard reference for irrigation water quality). It **predicts and informs**; it is not a measurement.
Every formula, assumption and source is listed here so anyone can check it. Code: `src/lib/model.ts`,
tests: `src/lib/model.test.ts`.

## Inputs
| Input | Unit | Meaning |
|---|---|---|
| `ECw` | dS/m | Salinity (electrical conductivity) of the irrigation water |
| crop | - | Picks the crop's salt-tolerance values (see `src/lib/crops.ts`) |
| current leaching fraction `LF` | 0-1 | Share of applied water that drains below the roots. Little = 5%, some = 10%, a lot = 20% |
| starting soil salinity `ECe0` | dS/m | Soil saturation-extract EC now. If unknown, the app assumes `ECe0 = ECw` |
| second water (optional) | dS/m, % | EC of a better water source and the share mixed in |

## Formulas
1. **Long-term root-zone salinity** (FAO 29, equation 8 with Table 3):

   `ECe = ECw × X(LF)`

   `X` is FAO 29's concentration factor for a 40-30-20-10 root water-uptake pattern. Between table rows the app
   interpolates linearly; outside the table it holds the end values.

   | LF | 0.05 | 0.10 | 0.15 | 0.20 | 0.25 | 0.30 | 0.40 | 0.50 | 0.60 | 0.70 | 0.80 |
   |---|---|---|---|---|---|---|---|---|---|---|---|
   | X | 3.2 | 2.1 | 1.6 | 1.3 | 1.2 | 1.0 | 0.9 | 0.8 | 0.7 | 0.6 | 0.6 |

2. **Leaching requirement**: the leaching fraction at which formula 1 gives `ECe` equal to the crop threshold `a`
   (Table 3 solved for LF). If that needs more than 50% leaching, the app says leaching alone can't reach full
   yield. FAO 29 also gives a direct equation, `LR = ECw / (5a − ECw)` (Rhoades 1974); we use the table for both
   steps so the prediction and the recommendation always agree.

3. **Relative yield** (Maas & Hoffman 1977):

   `Yield % = 100 − b × (ECe − a)` when `ECe > a`, else 100 (minimum 0)

4. **Year-by-year change** (app assumption, see below):

   `ECe(year + 1) = ECe(year) + k × (ECe_longterm − ECe(year))`, with `k = 0.5`

5. **Extra water** for the recommendation, relative to current practice:

   `extra = (1 − LF_current) / (1 − LF_recommended) − 1`

6. **Blending two waters** (FAO 29 treats a blend as a weighted average; see its Example 5):

   `ECw_mix = ECw1 × (1 − f) + ECw2 × f`, where `f` is the share of the second water

7. **Smallest share of the second water** that keeps root-zone salt at the crop threshold with the current
   leaching fraction: `ECw_target = a / X(LF)`, then `f = (ECw1 − ECw_target) / (ECw1 − ECw2)`

8. **Unit help**: a test report that gives total dissolved solids converts with `EC (dS/m) ≈ TDS (mg/L) / 640`
   (FAO 29). An EC in µS/cm is divided by 1000.

9. **Example water values**: two quick picks, about 7 and 14 dS/m, are the older and newer deep wells of one
   Liwa farm in the IWMI/ICBA report (about 4,500 and 9,000 mg/L, converted with formula 8). They are labelled
   as examples so people without a water test can start; a test of their own water is better.

10. **What can I grow with this water?** For every crop, the year-5 yield from formulas 1-4 with the current
    leaching fraction and with the recommended one (formula 2), listed best first. Same model, same inputs.

11. **Extra water in litres**: `extra litres = litres given now × extra % / 100`, from the person's own daily
    amount (for one tree or one area). No farm sizes or water use figures are assumed.

12. **Your well over time**: the person saves their own water tests (date and EC, kept only on the phone). With
    2+ tests at least 6 months apart, a least-squares straight line gives the change per year, and the same line
    5 years after the latest test gives a projected EC (never below 0; the simulator button caps it at 20 dS/m).
    It is a simple projection from the farm's own numbers, not a groundwater model: a well can change faster or
    slower. Shorter spans are not used because they mostly show season-to-season changes.

## Crop values
| Crop | Threshold `a` (dS/m) | Slope `b` (% per dS/m) |
|---|---|---|
| Date palm | 4.0 | 3.6 |
| Barley (forage) | 6.0 | 7.1 |
| Alfalfa | 2.0 | 7.3 |
| Tomato | 2.5 | 9.9 |
| Cucumber | 2.5 | 13.0 |
| Sorghum (grain) | 6.8 | 16 |
| Bermuda grass | 6.9 | 6.4 |
| Zucchini (squash) | 4.9 | 10.5 |
| Cabbage | 1.8 | 9.7 |
| Pepper | 1.5 | 14 |
| Lettuce | 1.3 | 13 |
| Onion (bulb) | 1.2 | 16 |
| Eggplant | 1.1 | 6.9 |
| Melon (muskmelon) | 1.0 | 8.4 |

All values exactly as printed in Maas & Grattan (1999), FAO Irrigation and Drainage Paper 61, Annex 1, Table
A1.1 (herbaceous crops) and A1.2 (date palm); the first five also match FAO 29 Table 4 and Maas & Hoffman (1977).
An automated test pins every value to that table. Only crops with both a threshold and a slope are included:
Rhodes grass, okra and watermelon have a tolerance rating only, so they are left out rather than estimated.
Notes from the table: sorghum is for grain yield; Bermuda grass is an average of several varieties; barley is
less tolerant at the seedling stage (keep ECe under 4-5 dS/m then). In gypsum-rich soils, plants tolerate about
2 dS/m more than these values.

**Caveat for date palm.** A six-year lysimeter study (Tripler et al. 2011) found date palm considerably less
salt-tolerant than these standard values suggest, and Khalas and Shahlah palms at ICBA lost more yield than
the model predicts (see the validation log). For those cultivars, treat the app's yield as optimistic.

## Assumptions (to validate)
- `k = 0.5` per year: soil moves halfway to its long-term level each year. This sets how fast the
  animation changes, and is the main value to check against measured field data.
- The 4 depth layers in the 3D view use a fixed shape (0.6, 0.85, 1.15, 1.4 × the average), meaning salt
  increases with depth under leaching. This is for illustration; the numbers shown are the root-zone average.
- Rainfall, soil texture, gypsum, drainage limits and irrigation method are not modelled. FAO notes plants in
  gypsum-rich soils tolerate about 2 dS/m more than the table values.

## Validation log
Checks against published numbers. All are automated in `src/lib/model.test.ts`, so they run on every change.

| # | Case | Published result | Eco Twin | Difference |
|---|---|---|---|---|
| 1 | FAO 29 Example 2: ECw 1.0 dS/m, LF 0.15 | ECe 1.6 dS/m | 1.6 dS/m | 0 (same method) |
| 2 | FAO 29 Example 5 (blending): 44% well water at 3.6 dS/m with canal water at 0.23 dS/m | blend ≤ 1.7 dS/m | 1.71 dS/m | within rounding |
| 3 | Lulu date palm, ICBA Dubai (Al-Muaini et al. 2019): water 5 vs 15 dS/m; applied 86 vs 56 kL per tree, tree use 51.1 vs 36.8 kL, so apparent LF 0.41 vs 0.34 | yield 45.9 vs 67.5 kg per tree = **68%** | predicted ECe 4.5 vs 14.4 dS/m, yield ratio **64%** | −4 points |
| 4 | Same study, Khalas and Shahlah palms (Al-Muaini et al. 2019b) | 48% and 46% | 64% (one value for all date palms) | model optimistic by 16–18 points |

Notes on case 3: the paper reports yield, not absolute soil ECe, so this tests the full chain (leaching →
salt → yield). Apparent LF is an upper bound, because soil evaporation is not in the tree water-use figure.
With the older direct formula (`ECw(1+LF)/(5LF)`) the same case gives 72%, so switching to FAO's Table 3
brought the prediction closer for Lulu and further for the less tolerant cultivars.

Still wanted: a Gulf field study reporting water EC, leaching and measured soil ECe together. The best
candidate is Al-Busaidi et al. (2012), barley under saline irrigation in Oman (ECw 3/6/9 dS/m × LF 0-0.25).

## Sources
- Ayers, R.S. & Westcot, D.W. (1985). *Water quality for agriculture.* FAO Irrigation and Drainage Paper 29
  Rev. 1. FAO, Rome. Section 2.2 and Table 3: https://www.fao.org/4/T0234E/T0234E02.htm
- Maas, E.V. & Hoffman, G.J. (1977). Crop salt tolerance: current assessment. *Journal of the Irrigation and
  Drainage Division, ASCE*, 103(IR2), 115-134.
- Maas, E.V. & Grattan, S.R. (1999), as tabulated in FAO Irrigation and Drainage Paper 61 (2002), Annex 1:
  https://www.fao.org/4/Y4263E/y4263e0e.htm
- Rhoades, J.D. (1974). Drainage for salinity control. In: *Drainage for Agriculture*, Agronomy Monograph 17.
- Al-Muaini, A. et al. (2019). Irrigation management with saline groundwater of a date palm cultivar in the
  hyper-arid United Arab Emirates. *Agricultural Water Management* 211:123-131.
  https://doi.org/10.1016/j.agwat.2018.09.042
- Al-Muaini, A. et al. (2019b). *Agricultural Water Management* 222. https://doi.org/10.1016/j.agwat.2019.05.022
- Tripler, E., Shani, U., Mualem, Y. & Ben-Gal, A. (2011). *Agricultural Water Management* 99(1):128-134.
  https://doi.org/10.1016/j.agwat.2011.06.010
- Al-Busaidi, A. et al. (2012). Estimating leaching requirements for barley growth under saline irrigation.
  *Journal of Agricultural and Marine Sciences* 17(1):1-8. https://jams.squ.edu.om/home/vol17/iss1/2/
- Fragaszy, S. & McDonnell, R. (2016). *Oasis at a crossroads: agriculture and groundwater in Liwa, UAE.*
  IWMI/ICBA. Source of the example well values (formula 9):
  https://gw-mena.iwmi.org/wp-content/uploads/sites/3/2017/04/Rep.15-Groundwater-governance-in-Liwa-oasis-report_final_cover.pdf
