#target indesign
/*
 * MT-Replacer 1.1.17
 * Based on indesign_eqn_mathml_replace_v5_inline_only.jsx.
 * Only diagonal fractions are eligible, including nested bevelled fractions.
 * Formulas with menclose remain MathType objects.
 * D4 (bare large operators) and D6 (primes) are supported.
 * D1/D2/D5/D7/D8/D9 remain strictly forbidden.
 * One complete formula is converted or left untouched. No partial replacement.
 * Output can replace an anchor or follow it, as tagged or directly formatted text.
 * No external dependencies or network requests at run time.
 */
(function () {

    // ===== data.js =====
    /*
     * Shared offline data for the MathML-to-text converter (ES3-compatible).
     * Upright-name sources: AMS amsopn operator names; KaTeX function list;
     * NIST DLMF notation; the project-approved extended name list.
     * Names are exact-token keys: lower case, normalized spaces, prefixed by '$'.
     * Original input text/case must be preserved by the renderer.
     *
     * Entity source: Python 3.12.16 stdlib html.entities.html5.
     * Only semicolon-terminated entries are included; the trailing ';' is removed.
     * Entity names remain case-sensitive. Values are Unicode character sequences.
     * Reference: https://www.w3.org/TR/xml-entity-names/ (3rd edition, 2023-03-07),
     * section 2.1: the HTML-MathML set equals the built-in HTML named-reference set.
     * https://docs.python.org/3/library/html.entities.html#html.entities.html5
     * Generated data contain 238 unique upright-name keys and 2125 entity-name keys.
     * All non-ASCII source characters are escaped as ES3-compatible UTF-16 units.
     */

    var MT_UPRIGHT_WORDS = {
        "$abs": true,
        "$acos": true,
        "$acosh": true,
        "$acot": true,
        "$acoth": true,
        "$acsc": true,
        "$acsch": true,
        "$adj": true,
        "$adjugate": true,
        "$ai": true,
        "$airy": true,
        "$am": true,
        "$and": true,
        "$arccos": true,
        "$arccosh": true,
        "$arccot": true,
        "$arccoth": true,
        "$arccsc": true,
        "$arccsch": true,
        "$arcctg": true,
        "$arcsec": true,
        "$arcsech": true,
        "$arcsin": true,
        "$arcsinh": true,
        "$arctan": true,
        "$arctanh": true,
        "$arctg": true,
        "$arg": true,
        "$arg max": true,
        "$arg min": true,
        "$argmax": true,
        "$argmin": true,
        "$asec": true,
        "$asech": true,
        "$asin": true,
        "$asinh": true,
        "$atan": true,
        "$atan2": true,
        "$atanh": true,
        "$aut": true,
        "$beta": true,
        "$betainc": true,
        "$betaln": true,
        "$bi": true,
        "$binom": true,
        "$cbrt": true,
        "$cd": true,
        "$cdf": true,
        "$ceil": true,
        "$ch": true,
        "$char": true,
        "$chi": true,
        "$ci": true,
        "$cin": true,
        "$cn": true,
        "$codom": true,
        "$cof": true,
        "$cofactor": true,
        "$col": true,
        "$cond": true,
        "$conj": true,
        "$const": true,
        "$corr": true,
        "$cos": true,
        "$cosec": true,
        "$cosh": true,
        "$cot": true,
        "$cotg": true,
        "$coth": true,
        "$cov": true,
        "$cs": true,
        "$csc": true,
        "$csch": true,
        "$ctg": true,
        "$cth": true,
        "$curl": true,
        "$dc": true,
        "$deg": true,
        "$det": true,
        "$diag": true,
        "$diam": true,
        "$digamma": true,
        "$dim": true,
        "$dist": true,
        "$div": true,
        "$dn": true,
        "$dom": true,
        "$ds": true,
        "$ei": true,
        "$ein": true,
        "$ellipe": true,
        "$ellipj": true,
        "$ellipk": true,
        "$else": true,
        "$end": true,
        "$erf": true,
        "$erfc": true,
        "$erfcinv": true,
        "$erfcx": true,
        "$erfi": true,
        "$erfinv": true,
        "$essinf": true,
        "$esssup": true,
        "$exp": true,
        "$exp10": true,
        "$exp2": true,
        "$expit": true,
        "$expm1": true,
        "$ext": true,
        "$factorial": true,
        "$false": true,
        "$floor": true,
        "$for": true,
        "$frac": true,
        "$fract": true,
        "$gal": true,
        "$gamma": true,
        "$gammainc": true,
        "$gammaincc": true,
        "$gammaln": true,
        "$gcd": true,
        "$gi": true,
        "$grad": true,
        "$hi": true,
        "$hom": true,
        "$hyp0f1": true,
        "$hyp1f1": true,
        "$hyp2f1": true,
        "$hyperu": true,
        "$hypot": true,
        "$id": true,
        "$if": true,
        "$im": true,
        "$inf": true,
        "$inj lim": true,
        "$injlim": true,
        "$ker": true,
        "$lambertw": true,
        "$lap": true,
        "$lb": true,
        "$lcm": true,
        "$lg": true,
        "$li": true,
        "$lim": true,
        "$lim inf": true,
        "$lim sup": true,
        "$liminf": true,
        "$limsup": true,
        "$ln": true,
        "$log": true,
        "$log10": true,
        "$log1p": true,
        "$log2": true,
        "$logit": true,
        "$max": true,
        "$mean": true,
        "$median": true,
        "$min": true,
        "$mod": true,
        "$mode": true,
        "$multinomial": true,
        "$nc": true,
        "$nd": true,
        "$not": true,
        "$ns": true,
        "$null": true,
        "$nullity": true,
        "$or": true,
        "$ord": true,
        "$osc": true,
        "$otherwise": true,
        "$pdf": true,
        "$plim": true,
        "$pmf": true,
        "$poch": true,
        "$polygamma": true,
        "$polylog": true,
        "$pr": true,
        "$prob": true,
        "$proj": true,
        "$proj lim": true,
        "$projlim": true,
        "$range": true,
        "$rank": true,
        "$re": true,
        "$res": true,
        "$rgamma": true,
        "$rk": true,
        "$root": true,
        "$rot": true,
        "$round": true,
        "$row": true,
        "$sc": true,
        "$sd": true,
        "$sec": true,
        "$sech": true,
        "$sgn": true,
        "$sh": true,
        "$shi": true,
        "$si": true,
        "$sign": true,
        "$signum": true,
        "$sin": true,
        "$sinc": true,
        "$sinh": true,
        "$sinhc": true,
        "$sn": true,
        "$span": true,
        "$spec": true,
        "$sqrt": true,
        "$std": true,
        "$sup": true,
        "$supp": true,
        "$tan": true,
        "$tanh": true,
        "$tg": true,
        "$th": true,
        "$then": true,
        "$tor": true,
        "$tr": true,
        "$trace": true,
        "$trigamma": true,
        "$true": true,
        "$trunc": true,
        "$var": true,
        "$vec": true,
        "$vol": true,
        "$where": true,
        "$with": true,
        "$zeta": true,
        "$\u0433\u0434\u0435": true,
        "$\u0434\u043b\u044f": true,
        "$\u0435\u0441\u043b\u0438": true,
        "$\u0438\u043d\u0430\u0447\u0435": true,
        "$\u043d\u043e\u0434": true,
        "$\u043d\u043e\u043a": true,
        "$\u043f\u0440\u0438": true,
        "$\u0440\u0430\u043d\u0433": true
    };

    /* Optional additional whole-token names; original case is allowed here. */
    var MT_EXTRA_UPRIGHT_WORDS = [];

    var MT_ENTITIES = {
        "$AElig": "\u00c6",
        "$AMP": "&",
        "$Aacute": "\u00c1",
        "$Abreve": "\u0102",
        "$Acirc": "\u00c2",
        "$Acy": "\u0410",
        "$Afr": "\ud835\udd04",
        "$Agrave": "\u00c0",
        "$Alpha": "\u0391",
        "$Amacr": "\u0100",
        "$And": "\u2a53",
        "$Aogon": "\u0104",
        "$Aopf": "\ud835\udd38",
        "$ApplyFunction": "\u2061",
        "$Aring": "\u00c5",
        "$Ascr": "\ud835\udc9c",
        "$Assign": "\u2254",
        "$Atilde": "\u00c3",
        "$Auml": "\u00c4",
        "$Backslash": "\u2216",
        "$Barv": "\u2ae7",
        "$Barwed": "\u2306",
        "$Bcy": "\u0411",
        "$Because": "\u2235",
        "$Bernoullis": "\u212c",
        "$Beta": "\u0392",
        "$Bfr": "\ud835\udd05",
        "$Bopf": "\ud835\udd39",
        "$Breve": "\u02d8",
        "$Bscr": "\u212c",
        "$Bumpeq": "\u224e",
        "$CHcy": "\u0427",
        "$COPY": "\u00a9",
        "$Cacute": "\u0106",
        "$Cap": "\u22d2",
        "$CapitalDifferentialD": "\u2145",
        "$Cayleys": "\u212d",
        "$Ccaron": "\u010c",
        "$Ccedil": "\u00c7",
        "$Ccirc": "\u0108",
        "$Cconint": "\u2230",
        "$Cdot": "\u010a",
        "$Cedilla": "\u00b8",
        "$CenterDot": "\u00b7",
        "$Cfr": "\u212d",
        "$Chi": "\u03a7",
        "$CircleDot": "\u2299",
        "$CircleMinus": "\u2296",
        "$CirclePlus": "\u2295",
        "$CircleTimes": "\u2297",
        "$ClockwiseContourIntegral": "\u2232",
        "$CloseCurlyDoubleQuote": "\u201d",
        "$CloseCurlyQuote": "\u2019",
        "$Colon": "\u2237",
        "$Colone": "\u2a74",
        "$Congruent": "\u2261",
        "$Conint": "\u222f",
        "$ContourIntegral": "\u222e",
        "$Copf": "\u2102",
        "$Coproduct": "\u2210",
        "$CounterClockwiseContourIntegral": "\u2233",
        "$Cross": "\u2a2f",
        "$Cscr": "\ud835\udc9e",
        "$Cup": "\u22d3",
        "$CupCap": "\u224d",
        "$DD": "\u2145",
        "$DDotrahd": "\u2911",
        "$DJcy": "\u0402",
        "$DScy": "\u0405",
        "$DZcy": "\u040f",
        "$Dagger": "\u2021",
        "$Darr": "\u21a1",
        "$Dashv": "\u2ae4",
        "$Dcaron": "\u010e",
        "$Dcy": "\u0414",
        "$Del": "\u2207",
        "$Delta": "\u0394",
        "$Dfr": "\ud835\udd07",
        "$DiacriticalAcute": "\u00b4",
        "$DiacriticalDot": "\u02d9",
        "$DiacriticalDoubleAcute": "\u02dd",
        "$DiacriticalGrave": "`",
        "$DiacriticalTilde": "\u02dc",
        "$Diamond": "\u22c4",
        "$DifferentialD": "\u2146",
        "$Dopf": "\ud835\udd3b",
        "$Dot": "\u00a8",
        "$DotDot": "\u20dc",
        "$DotEqual": "\u2250",
        "$DoubleContourIntegral": "\u222f",
        "$DoubleDot": "\u00a8",
        "$DoubleDownArrow": "\u21d3",
        "$DoubleLeftArrow": "\u21d0",
        "$DoubleLeftRightArrow": "\u21d4",
        "$DoubleLeftTee": "\u2ae4",
        "$DoubleLongLeftArrow": "\u27f8",
        "$DoubleLongLeftRightArrow": "\u27fa",
        "$DoubleLongRightArrow": "\u27f9",
        "$DoubleRightArrow": "\u21d2",
        "$DoubleRightTee": "\u22a8",
        "$DoubleUpArrow": "\u21d1",
        "$DoubleUpDownArrow": "\u21d5",
        "$DoubleVerticalBar": "\u2225",
        "$DownArrow": "\u2193",
        "$DownArrowBar": "\u2913",
        "$DownArrowUpArrow": "\u21f5",
        "$DownBreve": "\u0311",
        "$DownLeftRightVector": "\u2950",
        "$DownLeftTeeVector": "\u295e",
        "$DownLeftVector": "\u21bd",
        "$DownLeftVectorBar": "\u2956",
        "$DownRightTeeVector": "\u295f",
        "$DownRightVector": "\u21c1",
        "$DownRightVectorBar": "\u2957",
        "$DownTee": "\u22a4",
        "$DownTeeArrow": "\u21a7",
        "$Downarrow": "\u21d3",
        "$Dscr": "\ud835\udc9f",
        "$Dstrok": "\u0110",
        "$ENG": "\u014a",
        "$ETH": "\u00d0",
        "$Eacute": "\u00c9",
        "$Ecaron": "\u011a",
        "$Ecirc": "\u00ca",
        "$Ecy": "\u042d",
        "$Edot": "\u0116",
        "$Efr": "\ud835\udd08",
        "$Egrave": "\u00c8",
        "$Element": "\u2208",
        "$Emacr": "\u0112",
        "$EmptySmallSquare": "\u25fb",
        "$EmptyVerySmallSquare": "\u25ab",
        "$Eogon": "\u0118",
        "$Eopf": "\ud835\udd3c",
        "$Epsilon": "\u0395",
        "$Equal": "\u2a75",
        "$EqualTilde": "\u2242",
        "$Equilibrium": "\u21cc",
        "$Escr": "\u2130",
        "$Esim": "\u2a73",
        "$Eta": "\u0397",
        "$Euml": "\u00cb",
        "$Exists": "\u2203",
        "$ExponentialE": "\u2147",
        "$Fcy": "\u0424",
        "$Ffr": "\ud835\udd09",
        "$FilledSmallSquare": "\u25fc",
        "$FilledVerySmallSquare": "\u25aa",
        "$Fopf": "\ud835\udd3d",
        "$ForAll": "\u2200",
        "$Fouriertrf": "\u2131",
        "$Fscr": "\u2131",
        "$GJcy": "\u0403",
        "$GT": ">",
        "$Gamma": "\u0393",
        "$Gammad": "\u03dc",
        "$Gbreve": "\u011e",
        "$Gcedil": "\u0122",
        "$Gcirc": "\u011c",
        "$Gcy": "\u0413",
        "$Gdot": "\u0120",
        "$Gfr": "\ud835\udd0a",
        "$Gg": "\u22d9",
        "$Gopf": "\ud835\udd3e",
        "$GreaterEqual": "\u2265",
        "$GreaterEqualLess": "\u22db",
        "$GreaterFullEqual": "\u2267",
        "$GreaterGreater": "\u2aa2",
        "$GreaterLess": "\u2277",
        "$GreaterSlantEqual": "\u2a7e",
        "$GreaterTilde": "\u2273",
        "$Gscr": "\ud835\udca2",
        "$Gt": "\u226b",
        "$HARDcy": "\u042a",
        "$Hacek": "\u02c7",
        "$Hat": "^",
        "$Hcirc": "\u0124",
        "$Hfr": "\u210c",
        "$HilbertSpace": "\u210b",
        "$Hopf": "\u210d",
        "$HorizontalLine": "\u2500",
        "$Hscr": "\u210b",
        "$Hstrok": "\u0126",
        "$HumpDownHump": "\u224e",
        "$HumpEqual": "\u224f",
        "$IEcy": "\u0415",
        "$IJlig": "\u0132",
        "$IOcy": "\u0401",
        "$Iacute": "\u00cd",
        "$Icirc": "\u00ce",
        "$Icy": "\u0418",
        "$Idot": "\u0130",
        "$Ifr": "\u2111",
        "$Igrave": "\u00cc",
        "$Im": "\u2111",
        "$Imacr": "\u012a",
        "$ImaginaryI": "\u2148",
        "$Implies": "\u21d2",
        "$Int": "\u222c",
        "$Integral": "\u222b",
        "$Intersection": "\u22c2",
        "$InvisibleComma": "\u2063",
        "$InvisibleTimes": "\u2062",
        "$Iogon": "\u012e",
        "$Iopf": "\ud835\udd40",
        "$Iota": "\u0399",
        "$Iscr": "\u2110",
        "$Itilde": "\u0128",
        "$Iukcy": "\u0406",
        "$Iuml": "\u00cf",
        "$Jcirc": "\u0134",
        "$Jcy": "\u0419",
        "$Jfr": "\ud835\udd0d",
        "$Jopf": "\ud835\udd41",
        "$Jscr": "\ud835\udca5",
        "$Jsercy": "\u0408",
        "$Jukcy": "\u0404",
        "$KHcy": "\u0425",
        "$KJcy": "\u040c",
        "$Kappa": "\u039a",
        "$Kcedil": "\u0136",
        "$Kcy": "\u041a",
        "$Kfr": "\ud835\udd0e",
        "$Kopf": "\ud835\udd42",
        "$Kscr": "\ud835\udca6",
        "$LJcy": "\u0409",
        "$LT": "<",
        "$Lacute": "\u0139",
        "$Lambda": "\u039b",
        "$Lang": "\u27ea",
        "$Laplacetrf": "\u2112",
        "$Larr": "\u219e",
        "$Lcaron": "\u013d",
        "$Lcedil": "\u013b",
        "$Lcy": "\u041b",
        "$LeftAngleBracket": "\u27e8",
        "$LeftArrow": "\u2190",
        "$LeftArrowBar": "\u21e4",
        "$LeftArrowRightArrow": "\u21c6",
        "$LeftCeiling": "\u2308",
        "$LeftDoubleBracket": "\u27e6",
        "$LeftDownTeeVector": "\u2961",
        "$LeftDownVector": "\u21c3",
        "$LeftDownVectorBar": "\u2959",
        "$LeftFloor": "\u230a",
        "$LeftRightArrow": "\u2194",
        "$LeftRightVector": "\u294e",
        "$LeftTee": "\u22a3",
        "$LeftTeeArrow": "\u21a4",
        "$LeftTeeVector": "\u295a",
        "$LeftTriangle": "\u22b2",
        "$LeftTriangleBar": "\u29cf",
        "$LeftTriangleEqual": "\u22b4",
        "$LeftUpDownVector": "\u2951",
        "$LeftUpTeeVector": "\u2960",
        "$LeftUpVector": "\u21bf",
        "$LeftUpVectorBar": "\u2958",
        "$LeftVector": "\u21bc",
        "$LeftVectorBar": "\u2952",
        "$Leftarrow": "\u21d0",
        "$Leftrightarrow": "\u21d4",
        "$LessEqualGreater": "\u22da",
        "$LessFullEqual": "\u2266",
        "$LessGreater": "\u2276",
        "$LessLess": "\u2aa1",
        "$LessSlantEqual": "\u2a7d",
        "$LessTilde": "\u2272",
        "$Lfr": "\ud835\udd0f",
        "$Ll": "\u22d8",
        "$Lleftarrow": "\u21da",
        "$Lmidot": "\u013f",
        "$LongLeftArrow": "\u27f5",
        "$LongLeftRightArrow": "\u27f7",
        "$LongRightArrow": "\u27f6",
        "$Longleftarrow": "\u27f8",
        "$Longleftrightarrow": "\u27fa",
        "$Longrightarrow": "\u27f9",
        "$Lopf": "\ud835\udd43",
        "$LowerLeftArrow": "\u2199",
        "$LowerRightArrow": "\u2198",
        "$Lscr": "\u2112",
        "$Lsh": "\u21b0",
        "$Lstrok": "\u0141",
        "$Lt": "\u226a",
        "$Map": "\u2905",
        "$Mcy": "\u041c",
        "$MediumSpace": "\u205f",
        "$Mellintrf": "\u2133",
        "$Mfr": "\ud835\udd10",
        "$MinusPlus": "\u2213",
        "$Mopf": "\ud835\udd44",
        "$Mscr": "\u2133",
        "$Mu": "\u039c",
        "$NJcy": "\u040a",
        "$Nacute": "\u0143",
        "$Ncaron": "\u0147",
        "$Ncedil": "\u0145",
        "$Ncy": "\u041d",
        "$NegativeMediumSpace": "\u200b",
        "$NegativeThickSpace": "\u200b",
        "$NegativeThinSpace": "\u200b",
        "$NegativeVeryThinSpace": "\u200b",
        "$NestedGreaterGreater": "\u226b",
        "$NestedLessLess": "\u226a",
        "$NewLine": "\n",
        "$Nfr": "\ud835\udd11",
        "$NoBreak": "\u2060",
        "$NonBreakingSpace": "\u00a0",
        "$Nopf": "\u2115",
        "$Not": "\u2aec",
        "$NotCongruent": "\u2262",
        "$NotCupCap": "\u226d",
        "$NotDoubleVerticalBar": "\u2226",
        "$NotElement": "\u2209",
        "$NotEqual": "\u2260",
        "$NotEqualTilde": "\u2242\u0338",
        "$NotExists": "\u2204",
        "$NotGreater": "\u226f",
        "$NotGreaterEqual": "\u2271",
        "$NotGreaterFullEqual": "\u2267\u0338",
        "$NotGreaterGreater": "\u226b\u0338",
        "$NotGreaterLess": "\u2279",
        "$NotGreaterSlantEqual": "\u2a7e\u0338",
        "$NotGreaterTilde": "\u2275",
        "$NotHumpDownHump": "\u224e\u0338",
        "$NotHumpEqual": "\u224f\u0338",
        "$NotLeftTriangle": "\u22ea",
        "$NotLeftTriangleBar": "\u29cf\u0338",
        "$NotLeftTriangleEqual": "\u22ec",
        "$NotLess": "\u226e",
        "$NotLessEqual": "\u2270",
        "$NotLessGreater": "\u2278",
        "$NotLessLess": "\u226a\u0338",
        "$NotLessSlantEqual": "\u2a7d\u0338",
        "$NotLessTilde": "\u2274",
        "$NotNestedGreaterGreater": "\u2aa2\u0338",
        "$NotNestedLessLess": "\u2aa1\u0338",
        "$NotPrecedes": "\u2280",
        "$NotPrecedesEqual": "\u2aaf\u0338",
        "$NotPrecedesSlantEqual": "\u22e0",
        "$NotReverseElement": "\u220c",
        "$NotRightTriangle": "\u22eb",
        "$NotRightTriangleBar": "\u29d0\u0338",
        "$NotRightTriangleEqual": "\u22ed",
        "$NotSquareSubset": "\u228f\u0338",
        "$NotSquareSubsetEqual": "\u22e2",
        "$NotSquareSuperset": "\u2290\u0338",
        "$NotSquareSupersetEqual": "\u22e3",
        "$NotSubset": "\u2282\u20d2",
        "$NotSubsetEqual": "\u2288",
        "$NotSucceeds": "\u2281",
        "$NotSucceedsEqual": "\u2ab0\u0338",
        "$NotSucceedsSlantEqual": "\u22e1",
        "$NotSucceedsTilde": "\u227f\u0338",
        "$NotSuperset": "\u2283\u20d2",
        "$NotSupersetEqual": "\u2289",
        "$NotTilde": "\u2241",
        "$NotTildeEqual": "\u2244",
        "$NotTildeFullEqual": "\u2247",
        "$NotTildeTilde": "\u2249",
        "$NotVerticalBar": "\u2224",
        "$Nscr": "\ud835\udca9",
        "$Ntilde": "\u00d1",
        "$Nu": "\u039d",
        "$OElig": "\u0152",
        "$Oacute": "\u00d3",
        "$Ocirc": "\u00d4",
        "$Ocy": "\u041e",
        "$Odblac": "\u0150",
        "$Ofr": "\ud835\udd12",
        "$Ograve": "\u00d2",
        "$Omacr": "\u014c",
        "$Omega": "\u03a9",
        "$Omicron": "\u039f",
        "$Oopf": "\ud835\udd46",
        "$OpenCurlyDoubleQuote": "\u201c",
        "$OpenCurlyQuote": "\u2018",
        "$Or": "\u2a54",
        "$Oscr": "\ud835\udcaa",
        "$Oslash": "\u00d8",
        "$Otilde": "\u00d5",
        "$Otimes": "\u2a37",
        "$Ouml": "\u00d6",
        "$OverBar": "\u203e",
        "$OverBrace": "\u23de",
        "$OverBracket": "\u23b4",
        "$OverParenthesis": "\u23dc",
        "$PartialD": "\u2202",
        "$Pcy": "\u041f",
        "$Pfr": "\ud835\udd13",
        "$Phi": "\u03a6",
        "$Pi": "\u03a0",
        "$PlusMinus": "\u00b1",
        "$Poincareplane": "\u210c",
        "$Popf": "\u2119",
        "$Pr": "\u2abb",
        "$Precedes": "\u227a",
        "$PrecedesEqual": "\u2aaf",
        "$PrecedesSlantEqual": "\u227c",
        "$PrecedesTilde": "\u227e",
        "$Prime": "\u2033",
        "$Product": "\u220f",
        "$Proportion": "\u2237",
        "$Proportional": "\u221d",
        "$Pscr": "\ud835\udcab",
        "$Psi": "\u03a8",
        "$QUOT": "\"",
        "$Qfr": "\ud835\udd14",
        "$Qopf": "\u211a",
        "$Qscr": "\ud835\udcac",
        "$RBarr": "\u2910",
        "$REG": "\u00ae",
        "$Racute": "\u0154",
        "$Rang": "\u27eb",
        "$Rarr": "\u21a0",
        "$Rarrtl": "\u2916",
        "$Rcaron": "\u0158",
        "$Rcedil": "\u0156",
        "$Rcy": "\u0420",
        "$Re": "\u211c",
        "$ReverseElement": "\u220b",
        "$ReverseEquilibrium": "\u21cb",
        "$ReverseUpEquilibrium": "\u296f",
        "$Rfr": "\u211c",
        "$Rho": "\u03a1",
        "$RightAngleBracket": "\u27e9",
        "$RightArrow": "\u2192",
        "$RightArrowBar": "\u21e5",
        "$RightArrowLeftArrow": "\u21c4",
        "$RightCeiling": "\u2309",
        "$RightDoubleBracket": "\u27e7",
        "$RightDownTeeVector": "\u295d",
        "$RightDownVector": "\u21c2",
        "$RightDownVectorBar": "\u2955",
        "$RightFloor": "\u230b",
        "$RightTee": "\u22a2",
        "$RightTeeArrow": "\u21a6",
        "$RightTeeVector": "\u295b",
        "$RightTriangle": "\u22b3",
        "$RightTriangleBar": "\u29d0",
        "$RightTriangleEqual": "\u22b5",
        "$RightUpDownVector": "\u294f",
        "$RightUpTeeVector": "\u295c",
        "$RightUpVector": "\u21be",
        "$RightUpVectorBar": "\u2954",
        "$RightVector": "\u21c0",
        "$RightVectorBar": "\u2953",
        "$Rightarrow": "\u21d2",
        "$Ropf": "\u211d",
        "$RoundImplies": "\u2970",
        "$Rrightarrow": "\u21db",
        "$Rscr": "\u211b",
        "$Rsh": "\u21b1",
        "$RuleDelayed": "\u29f4",
        "$SHCHcy": "\u0429",
        "$SHcy": "\u0428",
        "$SOFTcy": "\u042c",
        "$Sacute": "\u015a",
        "$Sc": "\u2abc",
        "$Scaron": "\u0160",
        "$Scedil": "\u015e",
        "$Scirc": "\u015c",
        "$Scy": "\u0421",
        "$Sfr": "\ud835\udd16",
        "$ShortDownArrow": "\u2193",
        "$ShortLeftArrow": "\u2190",
        "$ShortRightArrow": "\u2192",
        "$ShortUpArrow": "\u2191",
        "$Sigma": "\u03a3",
        "$SmallCircle": "\u2218",
        "$Sopf": "\ud835\udd4a",
        "$Sqrt": "\u221a",
        "$Square": "\u25a1",
        "$SquareIntersection": "\u2293",
        "$SquareSubset": "\u228f",
        "$SquareSubsetEqual": "\u2291",
        "$SquareSuperset": "\u2290",
        "$SquareSupersetEqual": "\u2292",
        "$SquareUnion": "\u2294",
        "$Sscr": "\ud835\udcae",
        "$Star": "\u22c6",
        "$Sub": "\u22d0",
        "$Subset": "\u22d0",
        "$SubsetEqual": "\u2286",
        "$Succeeds": "\u227b",
        "$SucceedsEqual": "\u2ab0",
        "$SucceedsSlantEqual": "\u227d",
        "$SucceedsTilde": "\u227f",
        "$SuchThat": "\u220b",
        "$Sum": "\u2211",
        "$Sup": "\u22d1",
        "$Superset": "\u2283",
        "$SupersetEqual": "\u2287",
        "$Supset": "\u22d1",
        "$THORN": "\u00de",
        "$TRADE": "\u2122",
        "$TSHcy": "\u040b",
        "$TScy": "\u0426",
        "$Tab": "\t",
        "$Tau": "\u03a4",
        "$Tcaron": "\u0164",
        "$Tcedil": "\u0162",
        "$Tcy": "\u0422",
        "$Tfr": "\ud835\udd17",
        "$Therefore": "\u2234",
        "$Theta": "\u0398",
        "$ThickSpace": "\u205f\u200a",
        "$ThinSpace": "\u2009",
        "$Tilde": "\u223c",
        "$TildeEqual": "\u2243",
        "$TildeFullEqual": "\u2245",
        "$TildeTilde": "\u2248",
        "$Topf": "\ud835\udd4b",
        "$TripleDot": "\u20db",
        "$Tscr": "\ud835\udcaf",
        "$Tstrok": "\u0166",
        "$Uacute": "\u00da",
        "$Uarr": "\u219f",
        "$Uarrocir": "\u2949",
        "$Ubrcy": "\u040e",
        "$Ubreve": "\u016c",
        "$Ucirc": "\u00db",
        "$Ucy": "\u0423",
        "$Udblac": "\u0170",
        "$Ufr": "\ud835\udd18",
        "$Ugrave": "\u00d9",
        "$Umacr": "\u016a",
        "$UnderBar": "_",
        "$UnderBrace": "\u23df",
        "$UnderBracket": "\u23b5",
        "$UnderParenthesis": "\u23dd",
        "$Union": "\u22c3",
        "$UnionPlus": "\u228e",
        "$Uogon": "\u0172",
        "$Uopf": "\ud835\udd4c",
        "$UpArrow": "\u2191",
        "$UpArrowBar": "\u2912",
        "$UpArrowDownArrow": "\u21c5",
        "$UpDownArrow": "\u2195",
        "$UpEquilibrium": "\u296e",
        "$UpTee": "\u22a5",
        "$UpTeeArrow": "\u21a5",
        "$Uparrow": "\u21d1",
        "$Updownarrow": "\u21d5",
        "$UpperLeftArrow": "\u2196",
        "$UpperRightArrow": "\u2197",
        "$Upsi": "\u03d2",
        "$Upsilon": "\u03a5",
        "$Uring": "\u016e",
        "$Uscr": "\ud835\udcb0",
        "$Utilde": "\u0168",
        "$Uuml": "\u00dc",
        "$VDash": "\u22ab",
        "$Vbar": "\u2aeb",
        "$Vcy": "\u0412",
        "$Vdash": "\u22a9",
        "$Vdashl": "\u2ae6",
        "$Vee": "\u22c1",
        "$Verbar": "\u2016",
        "$Vert": "\u2016",
        "$VerticalBar": "\u2223",
        "$VerticalLine": "|",
        "$VerticalSeparator": "\u2758",
        "$VerticalTilde": "\u2240",
        "$VeryThinSpace": "\u200a",
        "$Vfr": "\ud835\udd19",
        "$Vopf": "\ud835\udd4d",
        "$Vscr": "\ud835\udcb1",
        "$Vvdash": "\u22aa",
        "$Wcirc": "\u0174",
        "$Wedge": "\u22c0",
        "$Wfr": "\ud835\udd1a",
        "$Wopf": "\ud835\udd4e",
        "$Wscr": "\ud835\udcb2",
        "$Xfr": "\ud835\udd1b",
        "$Xi": "\u039e",
        "$Xopf": "\ud835\udd4f",
        "$Xscr": "\ud835\udcb3",
        "$YAcy": "\u042f",
        "$YIcy": "\u0407",
        "$YUcy": "\u042e",
        "$Yacute": "\u00dd",
        "$Ycirc": "\u0176",
        "$Ycy": "\u042b",
        "$Yfr": "\ud835\udd1c",
        "$Yopf": "\ud835\udd50",
        "$Yscr": "\ud835\udcb4",
        "$Yuml": "\u0178",
        "$ZHcy": "\u0416",
        "$Zacute": "\u0179",
        "$Zcaron": "\u017d",
        "$Zcy": "\u0417",
        "$Zdot": "\u017b",
        "$ZeroWidthSpace": "\u200b",
        "$Zeta": "\u0396",
        "$Zfr": "\u2128",
        "$Zopf": "\u2124",
        "$Zscr": "\ud835\udcb5",
        "$aacute": "\u00e1",
        "$abreve": "\u0103",
        "$ac": "\u223e",
        "$acE": "\u223e\u0333",
        "$acd": "\u223f",
        "$acirc": "\u00e2",
        "$acute": "\u00b4",
        "$acy": "\u0430",
        "$aelig": "\u00e6",
        "$af": "\u2061",
        "$afr": "\ud835\udd1e",
        "$agrave": "\u00e0",
        "$alefsym": "\u2135",
        "$aleph": "\u2135",
        "$alpha": "\u03b1",
        "$amacr": "\u0101",
        "$amalg": "\u2a3f",
        "$amp": "&",
        "$and": "\u2227",
        "$andand": "\u2a55",
        "$andd": "\u2a5c",
        "$andslope": "\u2a58",
        "$andv": "\u2a5a",
        "$ang": "\u2220",
        "$ange": "\u29a4",
        "$angle": "\u2220",
        "$angmsd": "\u2221",
        "$angmsdaa": "\u29a8",
        "$angmsdab": "\u29a9",
        "$angmsdac": "\u29aa",
        "$angmsdad": "\u29ab",
        "$angmsdae": "\u29ac",
        "$angmsdaf": "\u29ad",
        "$angmsdag": "\u29ae",
        "$angmsdah": "\u29af",
        "$angrt": "\u221f",
        "$angrtvb": "\u22be",
        "$angrtvbd": "\u299d",
        "$angsph": "\u2222",
        "$angst": "\u00c5",
        "$angzarr": "\u237c",
        "$aogon": "\u0105",
        "$aopf": "\ud835\udd52",
        "$ap": "\u2248",
        "$apE": "\u2a70",
        "$apacir": "\u2a6f",
        "$ape": "\u224a",
        "$apid": "\u224b",
        "$apos": "'",
        "$approx": "\u2248",
        "$approxeq": "\u224a",
        "$aring": "\u00e5",
        "$ascr": "\ud835\udcb6",
        "$ast": "*",
        "$asymp": "\u2248",
        "$asympeq": "\u224d",
        "$atilde": "\u00e3",
        "$auml": "\u00e4",
        "$awconint": "\u2233",
        "$awint": "\u2a11",
        "$bNot": "\u2aed",
        "$backcong": "\u224c",
        "$backepsilon": "\u03f6",
        "$backprime": "\u2035",
        "$backsim": "\u223d",
        "$backsimeq": "\u22cd",
        "$barvee": "\u22bd",
        "$barwed": "\u2305",
        "$barwedge": "\u2305",
        "$bbrk": "\u23b5",
        "$bbrktbrk": "\u23b6",
        "$bcong": "\u224c",
        "$bcy": "\u0431",
        "$bdquo": "\u201e",
        "$becaus": "\u2235",
        "$because": "\u2235",
        "$bemptyv": "\u29b0",
        "$bepsi": "\u03f6",
        "$bernou": "\u212c",
        "$beta": "\u03b2",
        "$beth": "\u2136",
        "$between": "\u226c",
        "$bfr": "\ud835\udd1f",
        "$bigcap": "\u22c2",
        "$bigcirc": "\u25ef",
        "$bigcup": "\u22c3",
        "$bigodot": "\u2a00",
        "$bigoplus": "\u2a01",
        "$bigotimes": "\u2a02",
        "$bigsqcup": "\u2a06",
        "$bigstar": "\u2605",
        "$bigtriangledown": "\u25bd",
        "$bigtriangleup": "\u25b3",
        "$biguplus": "\u2a04",
        "$bigvee": "\u22c1",
        "$bigwedge": "\u22c0",
        "$bkarow": "\u290d",
        "$blacklozenge": "\u29eb",
        "$blacksquare": "\u25aa",
        "$blacktriangle": "\u25b4",
        "$blacktriangledown": "\u25be",
        "$blacktriangleleft": "\u25c2",
        "$blacktriangleright": "\u25b8",
        "$blank": "\u2423",
        "$blk12": "\u2592",
        "$blk14": "\u2591",
        "$blk34": "\u2593",
        "$block": "\u2588",
        "$bne": "=\u20e5",
        "$bnequiv": "\u2261\u20e5",
        "$bnot": "\u2310",
        "$bopf": "\ud835\udd53",
        "$bot": "\u22a5",
        "$bottom": "\u22a5",
        "$bowtie": "\u22c8",
        "$boxDL": "\u2557",
        "$boxDR": "\u2554",
        "$boxDl": "\u2556",
        "$boxDr": "\u2553",
        "$boxH": "\u2550",
        "$boxHD": "\u2566",
        "$boxHU": "\u2569",
        "$boxHd": "\u2564",
        "$boxHu": "\u2567",
        "$boxUL": "\u255d",
        "$boxUR": "\u255a",
        "$boxUl": "\u255c",
        "$boxUr": "\u2559",
        "$boxV": "\u2551",
        "$boxVH": "\u256c",
        "$boxVL": "\u2563",
        "$boxVR": "\u2560",
        "$boxVh": "\u256b",
        "$boxVl": "\u2562",
        "$boxVr": "\u255f",
        "$boxbox": "\u29c9",
        "$boxdL": "\u2555",
        "$boxdR": "\u2552",
        "$boxdl": "\u2510",
        "$boxdr": "\u250c",
        "$boxh": "\u2500",
        "$boxhD": "\u2565",
        "$boxhU": "\u2568",
        "$boxhd": "\u252c",
        "$boxhu": "\u2534",
        "$boxminus": "\u229f",
        "$boxplus": "\u229e",
        "$boxtimes": "\u22a0",
        "$boxuL": "\u255b",
        "$boxuR": "\u2558",
        "$boxul": "\u2518",
        "$boxur": "\u2514",
        "$boxv": "\u2502",
        "$boxvH": "\u256a",
        "$boxvL": "\u2561",
        "$boxvR": "\u255e",
        "$boxvh": "\u253c",
        "$boxvl": "\u2524",
        "$boxvr": "\u251c",
        "$bprime": "\u2035",
        "$breve": "\u02d8",
        "$brvbar": "\u00a6",
        "$bscr": "\ud835\udcb7",
        "$bsemi": "\u204f",
        "$bsim": "\u223d",
        "$bsime": "\u22cd",
        "$bsol": "\\",
        "$bsolb": "\u29c5",
        "$bsolhsub": "\u27c8",
        "$bull": "\u2022",
        "$bullet": "\u2022",
        "$bump": "\u224e",
        "$bumpE": "\u2aae",
        "$bumpe": "\u224f",
        "$bumpeq": "\u224f",
        "$cacute": "\u0107",
        "$cap": "\u2229",
        "$capand": "\u2a44",
        "$capbrcup": "\u2a49",
        "$capcap": "\u2a4b",
        "$capcup": "\u2a47",
        "$capdot": "\u2a40",
        "$caps": "\u2229\ufe00",
        "$caret": "\u2041",
        "$caron": "\u02c7",
        "$ccaps": "\u2a4d",
        "$ccaron": "\u010d",
        "$ccedil": "\u00e7",
        "$ccirc": "\u0109",
        "$ccups": "\u2a4c",
        "$ccupssm": "\u2a50",
        "$cdot": "\u010b",
        "$cedil": "\u00b8",
        "$cemptyv": "\u29b2",
        "$cent": "\u00a2",
        "$centerdot": "\u00b7",
        "$cfr": "\ud835\udd20",
        "$chcy": "\u0447",
        "$check": "\u2713",
        "$checkmark": "\u2713",
        "$chi": "\u03c7",
        "$cir": "\u25cb",
        "$cirE": "\u29c3",
        "$circ": "\u02c6",
        "$circeq": "\u2257",
        "$circlearrowleft": "\u21ba",
        "$circlearrowright": "\u21bb",
        "$circledR": "\u00ae",
        "$circledS": "\u24c8",
        "$circledast": "\u229b",
        "$circledcirc": "\u229a",
        "$circleddash": "\u229d",
        "$cire": "\u2257",
        "$cirfnint": "\u2a10",
        "$cirmid": "\u2aef",
        "$cirscir": "\u29c2",
        "$clubs": "\u2663",
        "$clubsuit": "\u2663",
        "$colon": ":",
        "$colone": "\u2254",
        "$coloneq": "\u2254",
        "$comma": ",",
        "$commat": "@",
        "$comp": "\u2201",
        "$compfn": "\u2218",
        "$complement": "\u2201",
        "$complexes": "\u2102",
        "$cong": "\u2245",
        "$congdot": "\u2a6d",
        "$conint": "\u222e",
        "$copf": "\ud835\udd54",
        "$coprod": "\u2210",
        "$copy": "\u00a9",
        "$copysr": "\u2117",
        "$crarr": "\u21b5",
        "$cross": "\u2717",
        "$cscr": "\ud835\udcb8",
        "$csub": "\u2acf",
        "$csube": "\u2ad1",
        "$csup": "\u2ad0",
        "$csupe": "\u2ad2",
        "$ctdot": "\u22ef",
        "$cudarrl": "\u2938",
        "$cudarrr": "\u2935",
        "$cuepr": "\u22de",
        "$cuesc": "\u22df",
        "$cularr": "\u21b6",
        "$cularrp": "\u293d",
        "$cup": "\u222a",
        "$cupbrcap": "\u2a48",
        "$cupcap": "\u2a46",
        "$cupcup": "\u2a4a",
        "$cupdot": "\u228d",
        "$cupor": "\u2a45",
        "$cups": "\u222a\ufe00",
        "$curarr": "\u21b7",
        "$curarrm": "\u293c",
        "$curlyeqprec": "\u22de",
        "$curlyeqsucc": "\u22df",
        "$curlyvee": "\u22ce",
        "$curlywedge": "\u22cf",
        "$curren": "\u00a4",
        "$curvearrowleft": "\u21b6",
        "$curvearrowright": "\u21b7",
        "$cuvee": "\u22ce",
        "$cuwed": "\u22cf",
        "$cwconint": "\u2232",
        "$cwint": "\u2231",
        "$cylcty": "\u232d",
        "$dArr": "\u21d3",
        "$dHar": "\u2965",
        "$dagger": "\u2020",
        "$daleth": "\u2138",
        "$darr": "\u2193",
        "$dash": "\u2010",
        "$dashv": "\u22a3",
        "$dbkarow": "\u290f",
        "$dblac": "\u02dd",
        "$dcaron": "\u010f",
        "$dcy": "\u0434",
        "$dd": "\u2146",
        "$ddagger": "\u2021",
        "$ddarr": "\u21ca",
        "$ddotseq": "\u2a77",
        "$deg": "\u00b0",
        "$delta": "\u03b4",
        "$demptyv": "\u29b1",
        "$dfisht": "\u297f",
        "$dfr": "\ud835\udd21",
        "$dharl": "\u21c3",
        "$dharr": "\u21c2",
        "$diam": "\u22c4",
        "$diamond": "\u22c4",
        "$diamondsuit": "\u2666",
        "$diams": "\u2666",
        "$die": "\u00a8",
        "$digamma": "\u03dd",
        "$disin": "\u22f2",
        "$div": "\u00f7",
        "$divide": "\u00f7",
        "$divideontimes": "\u22c7",
        "$divonx": "\u22c7",
        "$djcy": "\u0452",
        "$dlcorn": "\u231e",
        "$dlcrop": "\u230d",
        "$dollar": "$",
        "$dopf": "\ud835\udd55",
        "$dot": "\u02d9",
        "$doteq": "\u2250",
        "$doteqdot": "\u2251",
        "$dotminus": "\u2238",
        "$dotplus": "\u2214",
        "$dotsquare": "\u22a1",
        "$doublebarwedge": "\u2306",
        "$downarrow": "\u2193",
        "$downdownarrows": "\u21ca",
        "$downharpoonleft": "\u21c3",
        "$downharpoonright": "\u21c2",
        "$drbkarow": "\u2910",
        "$drcorn": "\u231f",
        "$drcrop": "\u230c",
        "$dscr": "\ud835\udcb9",
        "$dscy": "\u0455",
        "$dsol": "\u29f6",
        "$dstrok": "\u0111",
        "$dtdot": "\u22f1",
        "$dtri": "\u25bf",
        "$dtrif": "\u25be",
        "$duarr": "\u21f5",
        "$duhar": "\u296f",
        "$dwangle": "\u29a6",
        "$dzcy": "\u045f",
        "$dzigrarr": "\u27ff",
        "$eDDot": "\u2a77",
        "$eDot": "\u2251",
        "$eacute": "\u00e9",
        "$easter": "\u2a6e",
        "$ecaron": "\u011b",
        "$ecir": "\u2256",
        "$ecirc": "\u00ea",
        "$ecolon": "\u2255",
        "$ecy": "\u044d",
        "$edot": "\u0117",
        "$ee": "\u2147",
        "$efDot": "\u2252",
        "$efr": "\ud835\udd22",
        "$eg": "\u2a9a",
        "$egrave": "\u00e8",
        "$egs": "\u2a96",
        "$egsdot": "\u2a98",
        "$el": "\u2a99",
        "$elinters": "\u23e7",
        "$ell": "\u2113",
        "$els": "\u2a95",
        "$elsdot": "\u2a97",
        "$emacr": "\u0113",
        "$empty": "\u2205",
        "$emptyset": "\u2205",
        "$emptyv": "\u2205",
        "$emsp": "\u2003",
        "$emsp13": "\u2004",
        "$emsp14": "\u2005",
        "$eng": "\u014b",
        "$ensp": "\u2002",
        "$eogon": "\u0119",
        "$eopf": "\ud835\udd56",
        "$epar": "\u22d5",
        "$eparsl": "\u29e3",
        "$eplus": "\u2a71",
        "$epsi": "\u03b5",
        "$epsilon": "\u03b5",
        "$epsiv": "\u03f5",
        "$eqcirc": "\u2256",
        "$eqcolon": "\u2255",
        "$eqsim": "\u2242",
        "$eqslantgtr": "\u2a96",
        "$eqslantless": "\u2a95",
        "$equals": "=",
        "$equest": "\u225f",
        "$equiv": "\u2261",
        "$equivDD": "\u2a78",
        "$eqvparsl": "\u29e5",
        "$erDot": "\u2253",
        "$erarr": "\u2971",
        "$escr": "\u212f",
        "$esdot": "\u2250",
        "$esim": "\u2242",
        "$eta": "\u03b7",
        "$eth": "\u00f0",
        "$euml": "\u00eb",
        "$euro": "\u20ac",
        "$excl": "!",
        "$exist": "\u2203",
        "$expectation": "\u2130",
        "$exponentiale": "\u2147",
        "$fallingdotseq": "\u2252",
        "$fcy": "\u0444",
        "$female": "\u2640",
        "$ffilig": "\ufb03",
        "$fflig": "\ufb00",
        "$ffllig": "\ufb04",
        "$ffr": "\ud835\udd23",
        "$filig": "\ufb01",
        "$fjlig": "fj",
        "$flat": "\u266d",
        "$fllig": "\ufb02",
        "$fltns": "\u25b1",
        "$fnof": "\u0192",
        "$fopf": "\ud835\udd57",
        "$forall": "\u2200",
        "$fork": "\u22d4",
        "$forkv": "\u2ad9",
        "$fpartint": "\u2a0d",
        "$frac12": "\u00bd",
        "$frac13": "\u2153",
        "$frac14": "\u00bc",
        "$frac15": "\u2155",
        "$frac16": "\u2159",
        "$frac18": "\u215b",
        "$frac23": "\u2154",
        "$frac25": "\u2156",
        "$frac34": "\u00be",
        "$frac35": "\u2157",
        "$frac38": "\u215c",
        "$frac45": "\u2158",
        "$frac56": "\u215a",
        "$frac58": "\u215d",
        "$frac78": "\u215e",
        "$frasl": "\u2044",
        "$frown": "\u2322",
        "$fscr": "\ud835\udcbb",
        "$gE": "\u2267",
        "$gEl": "\u2a8c",
        "$gacute": "\u01f5",
        "$gamma": "\u03b3",
        "$gammad": "\u03dd",
        "$gap": "\u2a86",
        "$gbreve": "\u011f",
        "$gcirc": "\u011d",
        "$gcy": "\u0433",
        "$gdot": "\u0121",
        "$ge": "\u2265",
        "$gel": "\u22db",
        "$geq": "\u2265",
        "$geqq": "\u2267",
        "$geqslant": "\u2a7e",
        "$ges": "\u2a7e",
        "$gescc": "\u2aa9",
        "$gesdot": "\u2a80",
        "$gesdoto": "\u2a82",
        "$gesdotol": "\u2a84",
        "$gesl": "\u22db\ufe00",
        "$gesles": "\u2a94",
        "$gfr": "\ud835\udd24",
        "$gg": "\u226b",
        "$ggg": "\u22d9",
        "$gimel": "\u2137",
        "$gjcy": "\u0453",
        "$gl": "\u2277",
        "$glE": "\u2a92",
        "$gla": "\u2aa5",
        "$glj": "\u2aa4",
        "$gnE": "\u2269",
        "$gnap": "\u2a8a",
        "$gnapprox": "\u2a8a",
        "$gne": "\u2a88",
        "$gneq": "\u2a88",
        "$gneqq": "\u2269",
        "$gnsim": "\u22e7",
        "$gopf": "\ud835\udd58",
        "$grave": "`",
        "$gscr": "\u210a",
        "$gsim": "\u2273",
        "$gsime": "\u2a8e",
        "$gsiml": "\u2a90",
        "$gt": ">",
        "$gtcc": "\u2aa7",
        "$gtcir": "\u2a7a",
        "$gtdot": "\u22d7",
        "$gtlPar": "\u2995",
        "$gtquest": "\u2a7c",
        "$gtrapprox": "\u2a86",
        "$gtrarr": "\u2978",
        "$gtrdot": "\u22d7",
        "$gtreqless": "\u22db",
        "$gtreqqless": "\u2a8c",
        "$gtrless": "\u2277",
        "$gtrsim": "\u2273",
        "$gvertneqq": "\u2269\ufe00",
        "$gvnE": "\u2269\ufe00",
        "$hArr": "\u21d4",
        "$hairsp": "\u200a",
        "$half": "\u00bd",
        "$hamilt": "\u210b",
        "$hardcy": "\u044a",
        "$harr": "\u2194",
        "$harrcir": "\u2948",
        "$harrw": "\u21ad",
        "$hbar": "\u210f",
        "$hcirc": "\u0125",
        "$hearts": "\u2665",
        "$heartsuit": "\u2665",
        "$hellip": "\u2026",
        "$hercon": "\u22b9",
        "$hfr": "\ud835\udd25",
        "$hksearow": "\u2925",
        "$hkswarow": "\u2926",
        "$hoarr": "\u21ff",
        "$homtht": "\u223b",
        "$hookleftarrow": "\u21a9",
        "$hookrightarrow": "\u21aa",
        "$hopf": "\ud835\udd59",
        "$horbar": "\u2015",
        "$hscr": "\ud835\udcbd",
        "$hslash": "\u210f",
        "$hstrok": "\u0127",
        "$hybull": "\u2043",
        "$hyphen": "\u2010",
        "$iacute": "\u00ed",
        "$ic": "\u2063",
        "$icirc": "\u00ee",
        "$icy": "\u0438",
        "$iecy": "\u0435",
        "$iexcl": "\u00a1",
        "$iff": "\u21d4",
        "$ifr": "\ud835\udd26",
        "$igrave": "\u00ec",
        "$ii": "\u2148",
        "$iiiint": "\u2a0c",
        "$iiint": "\u222d",
        "$iinfin": "\u29dc",
        "$iiota": "\u2129",
        "$ijlig": "\u0133",
        "$imacr": "\u012b",
        "$image": "\u2111",
        "$imagline": "\u2110",
        "$imagpart": "\u2111",
        "$imath": "\u0131",
        "$imof": "\u22b7",
        "$imped": "\u01b5",
        "$in": "\u2208",
        "$incare": "\u2105",
        "$infin": "\u221e",
        "$infintie": "\u29dd",
        "$inodot": "\u0131",
        "$int": "\u222b",
        "$intcal": "\u22ba",
        "$integers": "\u2124",
        "$intercal": "\u22ba",
        "$intlarhk": "\u2a17",
        "$intprod": "\u2a3c",
        "$iocy": "\u0451",
        "$iogon": "\u012f",
        "$iopf": "\ud835\udd5a",
        "$iota": "\u03b9",
        "$iprod": "\u2a3c",
        "$iquest": "\u00bf",
        "$iscr": "\ud835\udcbe",
        "$isin": "\u2208",
        "$isinE": "\u22f9",
        "$isindot": "\u22f5",
        "$isins": "\u22f4",
        "$isinsv": "\u22f3",
        "$isinv": "\u2208",
        "$it": "\u2062",
        "$itilde": "\u0129",
        "$iukcy": "\u0456",
        "$iuml": "\u00ef",
        "$jcirc": "\u0135",
        "$jcy": "\u0439",
        "$jfr": "\ud835\udd27",
        "$jmath": "\u0237",
        "$jopf": "\ud835\udd5b",
        "$jscr": "\ud835\udcbf",
        "$jsercy": "\u0458",
        "$jukcy": "\u0454",
        "$kappa": "\u03ba",
        "$kappav": "\u03f0",
        "$kcedil": "\u0137",
        "$kcy": "\u043a",
        "$kfr": "\ud835\udd28",
        "$kgreen": "\u0138",
        "$khcy": "\u0445",
        "$kjcy": "\u045c",
        "$kopf": "\ud835\udd5c",
        "$kscr": "\ud835\udcc0",
        "$lAarr": "\u21da",
        "$lArr": "\u21d0",
        "$lAtail": "\u291b",
        "$lBarr": "\u290e",
        "$lE": "\u2266",
        "$lEg": "\u2a8b",
        "$lHar": "\u2962",
        "$lacute": "\u013a",
        "$laemptyv": "\u29b4",
        "$lagran": "\u2112",
        "$lambda": "\u03bb",
        "$lang": "\u27e8",
        "$langd": "\u2991",
        "$langle": "\u27e8",
        "$lap": "\u2a85",
        "$laquo": "\u00ab",
        "$larr": "\u2190",
        "$larrb": "\u21e4",
        "$larrbfs": "\u291f",
        "$larrfs": "\u291d",
        "$larrhk": "\u21a9",
        "$larrlp": "\u21ab",
        "$larrpl": "\u2939",
        "$larrsim": "\u2973",
        "$larrtl": "\u21a2",
        "$lat": "\u2aab",
        "$latail": "\u2919",
        "$late": "\u2aad",
        "$lates": "\u2aad\ufe00",
        "$lbarr": "\u290c",
        "$lbbrk": "\u2772",
        "$lbrace": "{",
        "$lbrack": "[",
        "$lbrke": "\u298b",
        "$lbrksld": "\u298f",
        "$lbrkslu": "\u298d",
        "$lcaron": "\u013e",
        "$lcedil": "\u013c",
        "$lceil": "\u2308",
        "$lcub": "{",
        "$lcy": "\u043b",
        "$ldca": "\u2936",
        "$ldquo": "\u201c",
        "$ldquor": "\u201e",
        "$ldrdhar": "\u2967",
        "$ldrushar": "\u294b",
        "$ldsh": "\u21b2",
        "$le": "\u2264",
        "$leftarrow": "\u2190",
        "$leftarrowtail": "\u21a2",
        "$leftharpoondown": "\u21bd",
        "$leftharpoonup": "\u21bc",
        "$leftleftarrows": "\u21c7",
        "$leftrightarrow": "\u2194",
        "$leftrightarrows": "\u21c6",
        "$leftrightharpoons": "\u21cb",
        "$leftrightsquigarrow": "\u21ad",
        "$leftthreetimes": "\u22cb",
        "$leg": "\u22da",
        "$leq": "\u2264",
        "$leqq": "\u2266",
        "$leqslant": "\u2a7d",
        "$les": "\u2a7d",
        "$lescc": "\u2aa8",
        "$lesdot": "\u2a7f",
        "$lesdoto": "\u2a81",
        "$lesdotor": "\u2a83",
        "$lesg": "\u22da\ufe00",
        "$lesges": "\u2a93",
        "$lessapprox": "\u2a85",
        "$lessdot": "\u22d6",
        "$lesseqgtr": "\u22da",
        "$lesseqqgtr": "\u2a8b",
        "$lessgtr": "\u2276",
        "$lesssim": "\u2272",
        "$lfisht": "\u297c",
        "$lfloor": "\u230a",
        "$lfr": "\ud835\udd29",
        "$lg": "\u2276",
        "$lgE": "\u2a91",
        "$lhard": "\u21bd",
        "$lharu": "\u21bc",
        "$lharul": "\u296a",
        "$lhblk": "\u2584",
        "$ljcy": "\u0459",
        "$ll": "\u226a",
        "$llarr": "\u21c7",
        "$llcorner": "\u231e",
        "$llhard": "\u296b",
        "$lltri": "\u25fa",
        "$lmidot": "\u0140",
        "$lmoust": "\u23b0",
        "$lmoustache": "\u23b0",
        "$lnE": "\u2268",
        "$lnap": "\u2a89",
        "$lnapprox": "\u2a89",
        "$lne": "\u2a87",
        "$lneq": "\u2a87",
        "$lneqq": "\u2268",
        "$lnsim": "\u22e6",
        "$loang": "\u27ec",
        "$loarr": "\u21fd",
        "$lobrk": "\u27e6",
        "$longleftarrow": "\u27f5",
        "$longleftrightarrow": "\u27f7",
        "$longmapsto": "\u27fc",
        "$longrightarrow": "\u27f6",
        "$looparrowleft": "\u21ab",
        "$looparrowright": "\u21ac",
        "$lopar": "\u2985",
        "$lopf": "\ud835\udd5d",
        "$loplus": "\u2a2d",
        "$lotimes": "\u2a34",
        "$lowast": "\u2217",
        "$lowbar": "_",
        "$loz": "\u25ca",
        "$lozenge": "\u25ca",
        "$lozf": "\u29eb",
        "$lpar": "(",
        "$lparlt": "\u2993",
        "$lrarr": "\u21c6",
        "$lrcorner": "\u231f",
        "$lrhar": "\u21cb",
        "$lrhard": "\u296d",
        "$lrm": "\u200e",
        "$lrtri": "\u22bf",
        "$lsaquo": "\u2039",
        "$lscr": "\ud835\udcc1",
        "$lsh": "\u21b0",
        "$lsim": "\u2272",
        "$lsime": "\u2a8d",
        "$lsimg": "\u2a8f",
        "$lsqb": "[",
        "$lsquo": "\u2018",
        "$lsquor": "\u201a",
        "$lstrok": "\u0142",
        "$lt": "<",
        "$ltcc": "\u2aa6",
        "$ltcir": "\u2a79",
        "$ltdot": "\u22d6",
        "$lthree": "\u22cb",
        "$ltimes": "\u22c9",
        "$ltlarr": "\u2976",
        "$ltquest": "\u2a7b",
        "$ltrPar": "\u2996",
        "$ltri": "\u25c3",
        "$ltrie": "\u22b4",
        "$ltrif": "\u25c2",
        "$lurdshar": "\u294a",
        "$luruhar": "\u2966",
        "$lvertneqq": "\u2268\ufe00",
        "$lvnE": "\u2268\ufe00",
        "$mDDot": "\u223a",
        "$macr": "\u00af",
        "$male": "\u2642",
        "$malt": "\u2720",
        "$maltese": "\u2720",
        "$map": "\u21a6",
        "$mapsto": "\u21a6",
        "$mapstodown": "\u21a7",
        "$mapstoleft": "\u21a4",
        "$mapstoup": "\u21a5",
        "$marker": "\u25ae",
        "$mcomma": "\u2a29",
        "$mcy": "\u043c",
        "$mdash": "\u2014",
        "$measuredangle": "\u2221",
        "$mfr": "\ud835\udd2a",
        "$mho": "\u2127",
        "$micro": "\u00b5",
        "$mid": "\u2223",
        "$midast": "*",
        "$midcir": "\u2af0",
        "$middot": "\u00b7",
        "$minus": "\u2212",
        "$minusb": "\u229f",
        "$minusd": "\u2238",
        "$minusdu": "\u2a2a",
        "$mlcp": "\u2adb",
        "$mldr": "\u2026",
        "$mnplus": "\u2213",
        "$models": "\u22a7",
        "$mopf": "\ud835\udd5e",
        "$mp": "\u2213",
        "$mscr": "\ud835\udcc2",
        "$mstpos": "\u223e",
        "$mu": "\u03bc",
        "$multimap": "\u22b8",
        "$mumap": "\u22b8",
        "$nGg": "\u22d9\u0338",
        "$nGt": "\u226b\u20d2",
        "$nGtv": "\u226b\u0338",
        "$nLeftarrow": "\u21cd",
        "$nLeftrightarrow": "\u21ce",
        "$nLl": "\u22d8\u0338",
        "$nLt": "\u226a\u20d2",
        "$nLtv": "\u226a\u0338",
        "$nRightarrow": "\u21cf",
        "$nVDash": "\u22af",
        "$nVdash": "\u22ae",
        "$nabla": "\u2207",
        "$nacute": "\u0144",
        "$nang": "\u2220\u20d2",
        "$nap": "\u2249",
        "$napE": "\u2a70\u0338",
        "$napid": "\u224b\u0338",
        "$napos": "\u0149",
        "$napprox": "\u2249",
        "$natur": "\u266e",
        "$natural": "\u266e",
        "$naturals": "\u2115",
        "$nbsp": "\u00a0",
        "$nbump": "\u224e\u0338",
        "$nbumpe": "\u224f\u0338",
        "$ncap": "\u2a43",
        "$ncaron": "\u0148",
        "$ncedil": "\u0146",
        "$ncong": "\u2247",
        "$ncongdot": "\u2a6d\u0338",
        "$ncup": "\u2a42",
        "$ncy": "\u043d",
        "$ndash": "\u2013",
        "$ne": "\u2260",
        "$neArr": "\u21d7",
        "$nearhk": "\u2924",
        "$nearr": "\u2197",
        "$nearrow": "\u2197",
        "$nedot": "\u2250\u0338",
        "$nequiv": "\u2262",
        "$nesear": "\u2928",
        "$nesim": "\u2242\u0338",
        "$nexist": "\u2204",
        "$nexists": "\u2204",
        "$nfr": "\ud835\udd2b",
        "$ngE": "\u2267\u0338",
        "$nge": "\u2271",
        "$ngeq": "\u2271",
        "$ngeqq": "\u2267\u0338",
        "$ngeqslant": "\u2a7e\u0338",
        "$nges": "\u2a7e\u0338",
        "$ngsim": "\u2275",
        "$ngt": "\u226f",
        "$ngtr": "\u226f",
        "$nhArr": "\u21ce",
        "$nharr": "\u21ae",
        "$nhpar": "\u2af2",
        "$ni": "\u220b",
        "$nis": "\u22fc",
        "$nisd": "\u22fa",
        "$niv": "\u220b",
        "$njcy": "\u045a",
        "$nlArr": "\u21cd",
        "$nlE": "\u2266\u0338",
        "$nlarr": "\u219a",
        "$nldr": "\u2025",
        "$nle": "\u2270",
        "$nleftarrow": "\u219a",
        "$nleftrightarrow": "\u21ae",
        "$nleq": "\u2270",
        "$nleqq": "\u2266\u0338",
        "$nleqslant": "\u2a7d\u0338",
        "$nles": "\u2a7d\u0338",
        "$nless": "\u226e",
        "$nlsim": "\u2274",
        "$nlt": "\u226e",
        "$nltri": "\u22ea",
        "$nltrie": "\u22ec",
        "$nmid": "\u2224",
        "$nopf": "\ud835\udd5f",
        "$not": "\u00ac",
        "$notin": "\u2209",
        "$notinE": "\u22f9\u0338",
        "$notindot": "\u22f5\u0338",
        "$notinva": "\u2209",
        "$notinvb": "\u22f7",
        "$notinvc": "\u22f6",
        "$notni": "\u220c",
        "$notniva": "\u220c",
        "$notnivb": "\u22fe",
        "$notnivc": "\u22fd",
        "$npar": "\u2226",
        "$nparallel": "\u2226",
        "$nparsl": "\u2afd\u20e5",
        "$npart": "\u2202\u0338",
        "$npolint": "\u2a14",
        "$npr": "\u2280",
        "$nprcue": "\u22e0",
        "$npre": "\u2aaf\u0338",
        "$nprec": "\u2280",
        "$npreceq": "\u2aaf\u0338",
        "$nrArr": "\u21cf",
        "$nrarr": "\u219b",
        "$nrarrc": "\u2933\u0338",
        "$nrarrw": "\u219d\u0338",
        "$nrightarrow": "\u219b",
        "$nrtri": "\u22eb",
        "$nrtrie": "\u22ed",
        "$nsc": "\u2281",
        "$nsccue": "\u22e1",
        "$nsce": "\u2ab0\u0338",
        "$nscr": "\ud835\udcc3",
        "$nshortmid": "\u2224",
        "$nshortparallel": "\u2226",
        "$nsim": "\u2241",
        "$nsime": "\u2244",
        "$nsimeq": "\u2244",
        "$nsmid": "\u2224",
        "$nspar": "\u2226",
        "$nsqsube": "\u22e2",
        "$nsqsupe": "\u22e3",
        "$nsub": "\u2284",
        "$nsubE": "\u2ac5\u0338",
        "$nsube": "\u2288",
        "$nsubset": "\u2282\u20d2",
        "$nsubseteq": "\u2288",
        "$nsubseteqq": "\u2ac5\u0338",
        "$nsucc": "\u2281",
        "$nsucceq": "\u2ab0\u0338",
        "$nsup": "\u2285",
        "$nsupE": "\u2ac6\u0338",
        "$nsupe": "\u2289",
        "$nsupset": "\u2283\u20d2",
        "$nsupseteq": "\u2289",
        "$nsupseteqq": "\u2ac6\u0338",
        "$ntgl": "\u2279",
        "$ntilde": "\u00f1",
        "$ntlg": "\u2278",
        "$ntriangleleft": "\u22ea",
        "$ntrianglelefteq": "\u22ec",
        "$ntriangleright": "\u22eb",
        "$ntrianglerighteq": "\u22ed",
        "$nu": "\u03bd",
        "$num": "#",
        "$numero": "\u2116",
        "$numsp": "\u2007",
        "$nvDash": "\u22ad",
        "$nvHarr": "\u2904",
        "$nvap": "\u224d\u20d2",
        "$nvdash": "\u22ac",
        "$nvge": "\u2265\u20d2",
        "$nvgt": ">\u20d2",
        "$nvinfin": "\u29de",
        "$nvlArr": "\u2902",
        "$nvle": "\u2264\u20d2",
        "$nvlt": "<\u20d2",
        "$nvltrie": "\u22b4\u20d2",
        "$nvrArr": "\u2903",
        "$nvrtrie": "\u22b5\u20d2",
        "$nvsim": "\u223c\u20d2",
        "$nwArr": "\u21d6",
        "$nwarhk": "\u2923",
        "$nwarr": "\u2196",
        "$nwarrow": "\u2196",
        "$nwnear": "\u2927",
        "$oS": "\u24c8",
        "$oacute": "\u00f3",
        "$oast": "\u229b",
        "$ocir": "\u229a",
        "$ocirc": "\u00f4",
        "$ocy": "\u043e",
        "$odash": "\u229d",
        "$odblac": "\u0151",
        "$odiv": "\u2a38",
        "$odot": "\u2299",
        "$odsold": "\u29bc",
        "$oelig": "\u0153",
        "$ofcir": "\u29bf",
        "$ofr": "\ud835\udd2c",
        "$ogon": "\u02db",
        "$ograve": "\u00f2",
        "$ogt": "\u29c1",
        "$ohbar": "\u29b5",
        "$ohm": "\u03a9",
        "$oint": "\u222e",
        "$olarr": "\u21ba",
        "$olcir": "\u29be",
        "$olcross": "\u29bb",
        "$oline": "\u203e",
        "$olt": "\u29c0",
        "$omacr": "\u014d",
        "$omega": "\u03c9",
        "$omicron": "\u03bf",
        "$omid": "\u29b6",
        "$ominus": "\u2296",
        "$oopf": "\ud835\udd60",
        "$opar": "\u29b7",
        "$operp": "\u29b9",
        "$oplus": "\u2295",
        "$or": "\u2228",
        "$orarr": "\u21bb",
        "$ord": "\u2a5d",
        "$order": "\u2134",
        "$orderof": "\u2134",
        "$ordf": "\u00aa",
        "$ordm": "\u00ba",
        "$origof": "\u22b6",
        "$oror": "\u2a56",
        "$orslope": "\u2a57",
        "$orv": "\u2a5b",
        "$oscr": "\u2134",
        "$oslash": "\u00f8",
        "$osol": "\u2298",
        "$otilde": "\u00f5",
        "$otimes": "\u2297",
        "$otimesas": "\u2a36",
        "$ouml": "\u00f6",
        "$ovbar": "\u233d",
        "$par": "\u2225",
        "$para": "\u00b6",
        "$parallel": "\u2225",
        "$parsim": "\u2af3",
        "$parsl": "\u2afd",
        "$part": "\u2202",
        "$pcy": "\u043f",
        "$percnt": "%",
        "$period": ".",
        "$permil": "\u2030",
        "$perp": "\u22a5",
        "$pertenk": "\u2031",
        "$pfr": "\ud835\udd2d",
        "$phi": "\u03c6",
        "$phiv": "\u03d5",
        "$phmmat": "\u2133",
        "$phone": "\u260e",
        "$pi": "\u03c0",
        "$pitchfork": "\u22d4",
        "$piv": "\u03d6",
        "$planck": "\u210f",
        "$planckh": "\u210e",
        "$plankv": "\u210f",
        "$plus": "+",
        "$plusacir": "\u2a23",
        "$plusb": "\u229e",
        "$pluscir": "\u2a22",
        "$plusdo": "\u2214",
        "$plusdu": "\u2a25",
        "$pluse": "\u2a72",
        "$plusmn": "\u00b1",
        "$plussim": "\u2a26",
        "$plustwo": "\u2a27",
        "$pm": "\u00b1",
        "$pointint": "\u2a15",
        "$popf": "\ud835\udd61",
        "$pound": "\u00a3",
        "$pr": "\u227a",
        "$prE": "\u2ab3",
        "$prap": "\u2ab7",
        "$prcue": "\u227c",
        "$pre": "\u2aaf",
        "$prec": "\u227a",
        "$precapprox": "\u2ab7",
        "$preccurlyeq": "\u227c",
        "$preceq": "\u2aaf",
        "$precnapprox": "\u2ab9",
        "$precneqq": "\u2ab5",
        "$precnsim": "\u22e8",
        "$precsim": "\u227e",
        "$prime": "\u2032",
        "$primes": "\u2119",
        "$prnE": "\u2ab5",
        "$prnap": "\u2ab9",
        "$prnsim": "\u22e8",
        "$prod": "\u220f",
        "$profalar": "\u232e",
        "$profline": "\u2312",
        "$profsurf": "\u2313",
        "$prop": "\u221d",
        "$propto": "\u221d",
        "$prsim": "\u227e",
        "$prurel": "\u22b0",
        "$pscr": "\ud835\udcc5",
        "$psi": "\u03c8",
        "$puncsp": "\u2008",
        "$qfr": "\ud835\udd2e",
        "$qint": "\u2a0c",
        "$qopf": "\ud835\udd62",
        "$qprime": "\u2057",
        "$qscr": "\ud835\udcc6",
        "$quaternions": "\u210d",
        "$quatint": "\u2a16",
        "$quest": "?",
        "$questeq": "\u225f",
        "$quot": "\"",
        "$rAarr": "\u21db",
        "$rArr": "\u21d2",
        "$rAtail": "\u291c",
        "$rBarr": "\u290f",
        "$rHar": "\u2964",
        "$race": "\u223d\u0331",
        "$racute": "\u0155",
        "$radic": "\u221a",
        "$raemptyv": "\u29b3",
        "$rang": "\u27e9",
        "$rangd": "\u2992",
        "$range": "\u29a5",
        "$rangle": "\u27e9",
        "$raquo": "\u00bb",
        "$rarr": "\u2192",
        "$rarrap": "\u2975",
        "$rarrb": "\u21e5",
        "$rarrbfs": "\u2920",
        "$rarrc": "\u2933",
        "$rarrfs": "\u291e",
        "$rarrhk": "\u21aa",
        "$rarrlp": "\u21ac",
        "$rarrpl": "\u2945",
        "$rarrsim": "\u2974",
        "$rarrtl": "\u21a3",
        "$rarrw": "\u219d",
        "$ratail": "\u291a",
        "$ratio": "\u2236",
        "$rationals": "\u211a",
        "$rbarr": "\u290d",
        "$rbbrk": "\u2773",
        "$rbrace": "}",
        "$rbrack": "]",
        "$rbrke": "\u298c",
        "$rbrksld": "\u298e",
        "$rbrkslu": "\u2990",
        "$rcaron": "\u0159",
        "$rcedil": "\u0157",
        "$rceil": "\u2309",
        "$rcub": "}",
        "$rcy": "\u0440",
        "$rdca": "\u2937",
        "$rdldhar": "\u2969",
        "$rdquo": "\u201d",
        "$rdquor": "\u201d",
        "$rdsh": "\u21b3",
        "$real": "\u211c",
        "$realine": "\u211b",
        "$realpart": "\u211c",
        "$reals": "\u211d",
        "$rect": "\u25ad",
        "$reg": "\u00ae",
        "$rfisht": "\u297d",
        "$rfloor": "\u230b",
        "$rfr": "\ud835\udd2f",
        "$rhard": "\u21c1",
        "$rharu": "\u21c0",
        "$rharul": "\u296c",
        "$rho": "\u03c1",
        "$rhov": "\u03f1",
        "$rightarrow": "\u2192",
        "$rightarrowtail": "\u21a3",
        "$rightharpoondown": "\u21c1",
        "$rightharpoonup": "\u21c0",
        "$rightleftarrows": "\u21c4",
        "$rightleftharpoons": "\u21cc",
        "$rightrightarrows": "\u21c9",
        "$rightsquigarrow": "\u219d",
        "$rightthreetimes": "\u22cc",
        "$ring": "\u02da",
        "$risingdotseq": "\u2253",
        "$rlarr": "\u21c4",
        "$rlhar": "\u21cc",
        "$rlm": "\u200f",
        "$rmoust": "\u23b1",
        "$rmoustache": "\u23b1",
        "$rnmid": "\u2aee",
        "$roang": "\u27ed",
        "$roarr": "\u21fe",
        "$robrk": "\u27e7",
        "$ropar": "\u2986",
        "$ropf": "\ud835\udd63",
        "$roplus": "\u2a2e",
        "$rotimes": "\u2a35",
        "$rpar": ")",
        "$rpargt": "\u2994",
        "$rppolint": "\u2a12",
        "$rrarr": "\u21c9",
        "$rsaquo": "\u203a",
        "$rscr": "\ud835\udcc7",
        "$rsh": "\u21b1",
        "$rsqb": "]",
        "$rsquo": "\u2019",
        "$rsquor": "\u2019",
        "$rthree": "\u22cc",
        "$rtimes": "\u22ca",
        "$rtri": "\u25b9",
        "$rtrie": "\u22b5",
        "$rtrif": "\u25b8",
        "$rtriltri": "\u29ce",
        "$ruluhar": "\u2968",
        "$rx": "\u211e",
        "$sacute": "\u015b",
        "$sbquo": "\u201a",
        "$sc": "\u227b",
        "$scE": "\u2ab4",
        "$scap": "\u2ab8",
        "$scaron": "\u0161",
        "$sccue": "\u227d",
        "$sce": "\u2ab0",
        "$scedil": "\u015f",
        "$scirc": "\u015d",
        "$scnE": "\u2ab6",
        "$scnap": "\u2aba",
        "$scnsim": "\u22e9",
        "$scpolint": "\u2a13",
        "$scsim": "\u227f",
        "$scy": "\u0441",
        "$sdot": "\u22c5",
        "$sdotb": "\u22a1",
        "$sdote": "\u2a66",
        "$seArr": "\u21d8",
        "$searhk": "\u2925",
        "$searr": "\u2198",
        "$searrow": "\u2198",
        "$sect": "\u00a7",
        "$semi": ";",
        "$seswar": "\u2929",
        "$setminus": "\u2216",
        "$setmn": "\u2216",
        "$sext": "\u2736",
        "$sfr": "\ud835\udd30",
        "$sfrown": "\u2322",
        "$sharp": "\u266f",
        "$shchcy": "\u0449",
        "$shcy": "\u0448",
        "$shortmid": "\u2223",
        "$shortparallel": "\u2225",
        "$shy": "\u00ad",
        "$sigma": "\u03c3",
        "$sigmaf": "\u03c2",
        "$sigmav": "\u03c2",
        "$sim": "\u223c",
        "$simdot": "\u2a6a",
        "$sime": "\u2243",
        "$simeq": "\u2243",
        "$simg": "\u2a9e",
        "$simgE": "\u2aa0",
        "$siml": "\u2a9d",
        "$simlE": "\u2a9f",
        "$simne": "\u2246",
        "$simplus": "\u2a24",
        "$simrarr": "\u2972",
        "$slarr": "\u2190",
        "$smallsetminus": "\u2216",
        "$smashp": "\u2a33",
        "$smeparsl": "\u29e4",
        "$smid": "\u2223",
        "$smile": "\u2323",
        "$smt": "\u2aaa",
        "$smte": "\u2aac",
        "$smtes": "\u2aac\ufe00",
        "$softcy": "\u044c",
        "$sol": "/",
        "$solb": "\u29c4",
        "$solbar": "\u233f",
        "$sopf": "\ud835\udd64",
        "$spades": "\u2660",
        "$spadesuit": "\u2660",
        "$spar": "\u2225",
        "$sqcap": "\u2293",
        "$sqcaps": "\u2293\ufe00",
        "$sqcup": "\u2294",
        "$sqcups": "\u2294\ufe00",
        "$sqsub": "\u228f",
        "$sqsube": "\u2291",
        "$sqsubset": "\u228f",
        "$sqsubseteq": "\u2291",
        "$sqsup": "\u2290",
        "$sqsupe": "\u2292",
        "$sqsupset": "\u2290",
        "$sqsupseteq": "\u2292",
        "$squ": "\u25a1",
        "$square": "\u25a1",
        "$squarf": "\u25aa",
        "$squf": "\u25aa",
        "$srarr": "\u2192",
        "$sscr": "\ud835\udcc8",
        "$ssetmn": "\u2216",
        "$ssmile": "\u2323",
        "$sstarf": "\u22c6",
        "$star": "\u2606",
        "$starf": "\u2605",
        "$straightepsilon": "\u03f5",
        "$straightphi": "\u03d5",
        "$strns": "\u00af",
        "$sub": "\u2282",
        "$subE": "\u2ac5",
        "$subdot": "\u2abd",
        "$sube": "\u2286",
        "$subedot": "\u2ac3",
        "$submult": "\u2ac1",
        "$subnE": "\u2acb",
        "$subne": "\u228a",
        "$subplus": "\u2abf",
        "$subrarr": "\u2979",
        "$subset": "\u2282",
        "$subseteq": "\u2286",
        "$subseteqq": "\u2ac5",
        "$subsetneq": "\u228a",
        "$subsetneqq": "\u2acb",
        "$subsim": "\u2ac7",
        "$subsub": "\u2ad5",
        "$subsup": "\u2ad3",
        "$succ": "\u227b",
        "$succapprox": "\u2ab8",
        "$succcurlyeq": "\u227d",
        "$succeq": "\u2ab0",
        "$succnapprox": "\u2aba",
        "$succneqq": "\u2ab6",
        "$succnsim": "\u22e9",
        "$succsim": "\u227f",
        "$sum": "\u2211",
        "$sung": "\u266a",
        "$sup": "\u2283",
        "$sup1": "\u00b9",
        "$sup2": "\u00b2",
        "$sup3": "\u00b3",
        "$supE": "\u2ac6",
        "$supdot": "\u2abe",
        "$supdsub": "\u2ad8",
        "$supe": "\u2287",
        "$supedot": "\u2ac4",
        "$suphsol": "\u27c9",
        "$suphsub": "\u2ad7",
        "$suplarr": "\u297b",
        "$supmult": "\u2ac2",
        "$supnE": "\u2acc",
        "$supne": "\u228b",
        "$supplus": "\u2ac0",
        "$supset": "\u2283",
        "$supseteq": "\u2287",
        "$supseteqq": "\u2ac6",
        "$supsetneq": "\u228b",
        "$supsetneqq": "\u2acc",
        "$supsim": "\u2ac8",
        "$supsub": "\u2ad4",
        "$supsup": "\u2ad6",
        "$swArr": "\u21d9",
        "$swarhk": "\u2926",
        "$swarr": "\u2199",
        "$swarrow": "\u2199",
        "$swnwar": "\u292a",
        "$szlig": "\u00df",
        "$target": "\u2316",
        "$tau": "\u03c4",
        "$tbrk": "\u23b4",
        "$tcaron": "\u0165",
        "$tcedil": "\u0163",
        "$tcy": "\u0442",
        "$tdot": "\u20db",
        "$telrec": "\u2315",
        "$tfr": "\ud835\udd31",
        "$there4": "\u2234",
        "$therefore": "\u2234",
        "$theta": "\u03b8",
        "$thetasym": "\u03d1",
        "$thetav": "\u03d1",
        "$thickapprox": "\u2248",
        "$thicksim": "\u223c",
        "$thinsp": "\u2009",
        "$thkap": "\u2248",
        "$thksim": "\u223c",
        "$thorn": "\u00fe",
        "$tilde": "\u02dc",
        "$times": "\u00d7",
        "$timesb": "\u22a0",
        "$timesbar": "\u2a31",
        "$timesd": "\u2a30",
        "$tint": "\u222d",
        "$toea": "\u2928",
        "$top": "\u22a4",
        "$topbot": "\u2336",
        "$topcir": "\u2af1",
        "$topf": "\ud835\udd65",
        "$topfork": "\u2ada",
        "$tosa": "\u2929",
        "$tprime": "\u2034",
        "$trade": "\u2122",
        "$triangle": "\u25b5",
        "$triangledown": "\u25bf",
        "$triangleleft": "\u25c3",
        "$trianglelefteq": "\u22b4",
        "$triangleq": "\u225c",
        "$triangleright": "\u25b9",
        "$trianglerighteq": "\u22b5",
        "$tridot": "\u25ec",
        "$trie": "\u225c",
        "$triminus": "\u2a3a",
        "$triplus": "\u2a39",
        "$trisb": "\u29cd",
        "$tritime": "\u2a3b",
        "$trpezium": "\u23e2",
        "$tscr": "\ud835\udcc9",
        "$tscy": "\u0446",
        "$tshcy": "\u045b",
        "$tstrok": "\u0167",
        "$twixt": "\u226c",
        "$twoheadleftarrow": "\u219e",
        "$twoheadrightarrow": "\u21a0",
        "$uArr": "\u21d1",
        "$uHar": "\u2963",
        "$uacute": "\u00fa",
        "$uarr": "\u2191",
        "$ubrcy": "\u045e",
        "$ubreve": "\u016d",
        "$ucirc": "\u00fb",
        "$ucy": "\u0443",
        "$udarr": "\u21c5",
        "$udblac": "\u0171",
        "$udhar": "\u296e",
        "$ufisht": "\u297e",
        "$ufr": "\ud835\udd32",
        "$ugrave": "\u00f9",
        "$uharl": "\u21bf",
        "$uharr": "\u21be",
        "$uhblk": "\u2580",
        "$ulcorn": "\u231c",
        "$ulcorner": "\u231c",
        "$ulcrop": "\u230f",
        "$ultri": "\u25f8",
        "$umacr": "\u016b",
        "$uml": "\u00a8",
        "$uogon": "\u0173",
        "$uopf": "\ud835\udd66",
        "$uparrow": "\u2191",
        "$updownarrow": "\u2195",
        "$upharpoonleft": "\u21bf",
        "$upharpoonright": "\u21be",
        "$uplus": "\u228e",
        "$upsi": "\u03c5",
        "$upsih": "\u03d2",
        "$upsilon": "\u03c5",
        "$upuparrows": "\u21c8",
        "$urcorn": "\u231d",
        "$urcorner": "\u231d",
        "$urcrop": "\u230e",
        "$uring": "\u016f",
        "$urtri": "\u25f9",
        "$uscr": "\ud835\udcca",
        "$utdot": "\u22f0",
        "$utilde": "\u0169",
        "$utri": "\u25b5",
        "$utrif": "\u25b4",
        "$uuarr": "\u21c8",
        "$uuml": "\u00fc",
        "$uwangle": "\u29a7",
        "$vArr": "\u21d5",
        "$vBar": "\u2ae8",
        "$vBarv": "\u2ae9",
        "$vDash": "\u22a8",
        "$vangrt": "\u299c",
        "$varepsilon": "\u03f5",
        "$varkappa": "\u03f0",
        "$varnothing": "\u2205",
        "$varphi": "\u03d5",
        "$varpi": "\u03d6",
        "$varpropto": "\u221d",
        "$varr": "\u2195",
        "$varrho": "\u03f1",
        "$varsigma": "\u03c2",
        "$varsubsetneq": "\u228a\ufe00",
        "$varsubsetneqq": "\u2acb\ufe00",
        "$varsupsetneq": "\u228b\ufe00",
        "$varsupsetneqq": "\u2acc\ufe00",
        "$vartheta": "\u03d1",
        "$vartriangleleft": "\u22b2",
        "$vartriangleright": "\u22b3",
        "$vcy": "\u0432",
        "$vdash": "\u22a2",
        "$vee": "\u2228",
        "$veebar": "\u22bb",
        "$veeeq": "\u225a",
        "$vellip": "\u22ee",
        "$verbar": "|",
        "$vert": "|",
        "$vfr": "\ud835\udd33",
        "$vltri": "\u22b2",
        "$vnsub": "\u2282\u20d2",
        "$vnsup": "\u2283\u20d2",
        "$vopf": "\ud835\udd67",
        "$vprop": "\u221d",
        "$vrtri": "\u22b3",
        "$vscr": "\ud835\udccb",
        "$vsubnE": "\u2acb\ufe00",
        "$vsubne": "\u228a\ufe00",
        "$vsupnE": "\u2acc\ufe00",
        "$vsupne": "\u228b\ufe00",
        "$vzigzag": "\u299a",
        "$wcirc": "\u0175",
        "$wedbar": "\u2a5f",
        "$wedge": "\u2227",
        "$wedgeq": "\u2259",
        "$weierp": "\u2118",
        "$wfr": "\ud835\udd34",
        "$wopf": "\ud835\udd68",
        "$wp": "\u2118",
        "$wr": "\u2240",
        "$wreath": "\u2240",
        "$wscr": "\ud835\udccc",
        "$xcap": "\u22c2",
        "$xcirc": "\u25ef",
        "$xcup": "\u22c3",
        "$xdtri": "\u25bd",
        "$xfr": "\ud835\udd35",
        "$xhArr": "\u27fa",
        "$xharr": "\u27f7",
        "$xi": "\u03be",
        "$xlArr": "\u27f8",
        "$xlarr": "\u27f5",
        "$xmap": "\u27fc",
        "$xnis": "\u22fb",
        "$xodot": "\u2a00",
        "$xopf": "\ud835\udd69",
        "$xoplus": "\u2a01",
        "$xotime": "\u2a02",
        "$xrArr": "\u27f9",
        "$xrarr": "\u27f6",
        "$xscr": "\ud835\udccd",
        "$xsqcup": "\u2a06",
        "$xuplus": "\u2a04",
        "$xutri": "\u25b3",
        "$xvee": "\u22c1",
        "$xwedge": "\u22c0",
        "$yacute": "\u00fd",
        "$yacy": "\u044f",
        "$ycirc": "\u0177",
        "$ycy": "\u044b",
        "$yen": "\u00a5",
        "$yfr": "\ud835\udd36",
        "$yicy": "\u0457",
        "$yopf": "\ud835\udd6a",
        "$yscr": "\ud835\udcce",
        "$yucy": "\u044e",
        "$yuml": "\u00ff",
        "$zacute": "\u017a",
        "$zcaron": "\u017e",
        "$zcy": "\u0437",
        "$zdot": "\u017c",
        "$zeetrf": "\u2128",
        "$zeta": "\u03b6",
        "$zfr": "\ud835\udd37",
        "$zhcy": "\u0436",
        "$zigrarr": "\u21dd",
        "$zopf": "\ud835\udd6b",
        "$zscr": "\ud835\udccf",
        "$zwj": "\u200d",
        "$zwnj": "\u200c"
    };

    // ===== xml_core.js =====
    /*
     * Standalone ES3 XML reader for MT-Replacer.
     * No document changes, external resources, DTD expansion, or markup repairs.
     * MT_ENTITIES, when present, maps "$entityName" to decoded Unicode strings.
     */
    function parseXMLMathML(xml) {
        var MAX_INPUT = 4 * 1024 * 1024;
        var MAX_DEPTH = 256;
        var MAX_NODES = 100000;
        var XML_NS = "http://www.w3.org/XML/1998/namespace";
        var XMLNS_NS = "http://www.w3.org/2000/xmlns/";
        var pos = 0;
        var count = 0;
        var currentPath = "/";
        var notes = [];
        var own = Object.prototype.hasOwnProperty;

        function has(object, key) {
            return own.call(object, key);
        }

        function fail(code, message, offset, path) {
            var at = typeof offset === "number" ? offset : pos;
            var error = new Error(code + ": " + message + " (offset " + at + ")");
            error.mtXmlCode = code;
            error.mtXmlPath = path || currentPath || "/";
            error.mtXmlOffset = at;
            throw error;
        }

        function reserveNode(offset) {
            count++;
            if (count > MAX_NODES) {
                fail("XML_NODE_LIMIT", "More than " + MAX_NODES + " elements, attributes, or text nodes", offset);
            }
        }

        function isSpace(ch) {
            return ch === " " || ch === "\t" || ch === "\r" || ch === "\n";
        }

        function skipSpace() {
            var start = pos;
            while (pos < xml.length && isSpace(xml.charAt(pos))) pos++;
            return pos !== start;
        }

        function starts(value) {
            return xml.substr(pos, value.length) === value;
        }

        function pointAt(value, at, sourceOffset) {
            var first = value.charCodeAt(at);
            if (first >= 0xD800 && first <= 0xDBFF) {
                var second = value.charCodeAt(at + 1);
                if (!(second >= 0xDC00 && second <= 0xDFFF)) {
                    fail("XML_CHARACTER", "Unpaired high surrogate", sourceOffset + at);
                }
                return { value: 0x10000 + (first - 0xD800) * 1024 + second - 0xDC00, length: 2 };
            }
            if (first >= 0xDC00 && first <= 0xDFFF) {
                fail("XML_CHARACTER", "Unpaired low surrogate", sourceOffset + at);
            }
            return { value: first, length: 1 };
        }

        function isXMLCharacter(cp) {
            return cp === 9 || cp === 10 || cp === 13 ||
                (cp >= 0x20 && cp <= 0xD7FF) ||
                (cp >= 0xE000 && cp <= 0xFFFD) ||
                (cp >= 0x10000 && cp <= 0x10FFFF);
        }

        function validateCharacters(value, sourceOffset) {
            var at = 0;
            while (at < value.length) {
                var cp = pointAt(value, at, sourceOffset);
                if (!isXMLCharacter(cp.value)) {
                    fail("XML_CHARACTER", "Character is not permitted by XML 1.0", sourceOffset + at);
                }
                at += cp.length;
            }
        }

        function fromPoint(cp, sourceOffset) {
            if (!isXMLCharacter(cp)) {
                fail("XML_CHARACTER_REFERENCE", "Numeric reference is not a permitted XML 1.0 character", sourceOffset);
            }
            if (cp <= 0xFFFF) return String.fromCharCode(cp);
            cp -= 0x10000;
            return String.fromCharCode(0xD800 + Math.floor(cp / 1024), 0xDC00 + (cp % 1024));
        }

        function isNameStart(cp) {
            return cp === 58 || cp === 95 || (cp >= 65 && cp <= 90) || (cp >= 97 && cp <= 122) ||
                (cp >= 0xC0 && cp <= 0xD6) || (cp >= 0xD8 && cp <= 0xF6) ||
                (cp >= 0xF8 && cp <= 0x2FF) || (cp >= 0x370 && cp <= 0x37D) ||
                (cp >= 0x37F && cp <= 0x1FFF) || (cp >= 0x200C && cp <= 0x200D) ||
                (cp >= 0x2070 && cp <= 0x218F) || (cp >= 0x2C00 && cp <= 0x2FEF) ||
                (cp >= 0x3001 && cp <= 0xD7FF) || (cp >= 0xF900 && cp <= 0xFDCF) ||
                (cp >= 0xFDF0 && cp <= 0xFFFD) || (cp >= 0x10000 && cp <= 0xEFFFF);
        }

        function isNamePart(cp) {
            return isNameStart(cp) || cp === 45 || cp === 46 || (cp >= 48 && cp <= 57) || cp === 0xB7 ||
                (cp >= 0x300 && cp <= 0x36F) || (cp >= 0x203F && cp <= 0x2040);
        }

        function isNameString(value, sourceOffset) {
            if (value === "") return false;
            var at = 0;
            var cp = pointAt(value, at, sourceOffset);
            if (!isNameStart(cp.value)) return false;
            at += cp.length;
            while (at < value.length) {
                cp = pointAt(value, at, sourceOffset);
                if (!isNamePart(cp.value)) return false;
                at += cp.length;
            }
            return true;
        }

        function readName() {
            var begin = pos;
            if (pos >= xml.length) fail("XML_NAME", "Expected an XML name", begin);
            var cp = pointAt(xml, pos, 0);
            if (!isNameStart(cp.value)) fail("XML_NAME", "Expected an XML name", begin);
            pos += cp.length;
            while (pos < xml.length) {
                cp = pointAt(xml, pos, 0);
                if (!isNamePart(cp.value)) break;
                pos += cp.length;
            }
            return xml.substring(begin, pos);
        }

        function splitQName(qname, offset) {
            var colon = qname.indexOf(":");
            if (colon < 0) return { prefix: "", name: qname };
            if (colon === 0 || colon === qname.length - 1 || qname.indexOf(":", colon + 1) >= 0) {
                fail("XML_QNAME", "Invalid qualified name " + qname, offset);
            }
            var local = qname.substring(colon + 1);
            var first = pointAt(local, 0, offset + colon + 1);
            if (!isNameStart(first.value) || first.value === 58) {
                fail("XML_QNAME", "Invalid local name in " + qname, offset);
            }
            return { prefix: qname.substring(0, colon), name: local };
        }

        function normalizeLiteral(value, attribute) {
            // Normalize only literal source characters. Keep the original input
            // and offsets intact, and do not alter numeric character references.
            value = value.replace(/\r\n?/g, "\n");
            return attribute ? value.replace(/[\t\n]/g, " ") : value;
        }

        function decodeEntities(value, sourceOffset, attribute) {
            var parts = [];
            var begin = 0;
            var at = 0;
            while (at < value.length) {
                if (value.charAt(at) !== "&") {
                    at++;
                    continue;
                }
                if (at > begin) {
                    var literal = value.substring(begin, at);
                    validateCharacters(literal, sourceOffset + begin);
                    parts.push(normalizeLiteral(literal, attribute));
                }
                var end = value.indexOf(";", at + 1);
                if (end < 0) fail("XML_ENTITY", "Unterminated entity reference", sourceOffset + at);
                var entity = value.substring(at + 1, end);
                var decoded;
                if (/^#x[0-9A-Fa-f]+$/.test(entity)) {
                    decoded = fromPoint(parseInt(entity.substring(2), 16), sourceOffset + at);
                } else if (/^#[0-9]+$/.test(entity)) {
                    decoded = fromPoint(parseInt(entity.substring(1), 10), sourceOffset + at);
                } else if (entity === "lt") {
                    decoded = "<";
                } else if (entity === "gt") {
                    decoded = ">";
                } else if (entity === "amp") {
                    decoded = "&";
                } else if (entity === "quot") {
                    decoded = '"';
                } else if (entity === "apos") {
                    decoded = "'";
                } else {
                    if (!isNameString(entity, sourceOffset + at + 1)) {
                        fail("XML_ENTITY", "Invalid entity reference &" + entity + ";", sourceOffset + at);
                    }
                    if (typeof MT_ENTITIES === "undefined" || !MT_ENTITIES || !has(MT_ENTITIES, "$" + entity)) {
                        fail("XML_ENTITY", "Unknown entity reference &" + entity + ";", sourceOffset + at);
                    }
                    decoded = MT_ENTITIES["$" + entity];
                    if (typeof decoded !== "string") {
                        fail("XML_ENTITY_TABLE", "Entity mapping is not a string: " + entity, sourceOffset + at);
                    }
                    validateCharacters(decoded, sourceOffset + at);
                    if (attribute) decoded = decoded.replace(/[\t\r\n]/g, " ");
                }
                parts.push(decoded);
                at = end + 1;
                begin = at;
            }
            if (begin < value.length) {
                var tail = value.substring(begin);
                validateCharacters(tail, sourceOffset + begin);
                parts.push(normalizeLiteral(tail, attribute));
            }
            return parts.join("");
        }

        function readQuoted(decode, forbidLess) {
            var quote = xml.charAt(pos);
            if (quote !== '"' && quote !== "'") fail("XML_ATTRIBUTE", "Expected a quoted value");
            pos++;
            var begin = pos;
            var end = xml.indexOf(quote, begin);
            if (end < 0) fail("XML_ATTRIBUTE", "Unterminated quoted value", begin - 1);
            var value = xml.substring(begin, end);
            var less = forbidLess ? value.indexOf("<") : -1;
            if (less >= 0) fail("XML_ATTRIBUTE", "Unescaped < in an attribute value", begin + less);
            pos = end + 1;
            if (decode) return decodeEntities(value, begin, true);
            validateCharacters(value, begin);
            return value;
        }

        function readComment() {
            var begin = pos;
            var end = xml.indexOf("-->", pos + 4);
            if (end < 0) fail("XML_COMMENT", "Unterminated comment", begin);
            var value = xml.substring(pos + 4, end);
            if (value.indexOf("--") >= 0 || value.charAt(value.length - 1) === "-") {
                fail("XML_COMMENT", "Double hyphen is not permitted inside a comment", begin);
            }
            validateCharacters(value, pos + 4);
            pos = end + 3;
        }

        function readXMLDeclaration(begin) {
            var fields = [];
            while (true) {
                var separated = skipSpace();
                if (starts("?>")) {
                    pos += 2;
                    break;
                }
                if (!separated) fail("XML_DECLARATION", "Expected whitespace before declaration attribute");
                var at = pos;
                var name = readName();
                skipSpace();
                if (xml.charAt(pos) !== "=") fail("XML_DECLARATION", "Expected = after " + name);
                pos++;
                skipSpace();
                var value = readQuoted(false, true);
                fields.push({ name: name, value: value, offset: at });
                if (fields.length > 3) fail("XML_DECLARATION", "Too many declaration attributes", at);
            }
            if (!fields.length || fields[0].name !== "version" || fields[0].value !== "1.0") {
                fail("XML_DECLARATION", "Only an XML 1.0 declaration is supported", begin);
            }
            var next = 1;
            if (next < fields.length && fields[next].name === "encoding") {
                if (!/^[A-Za-z][A-Za-z0-9._-]*$/.test(fields[next].value)) {
                    fail("XML_DECLARATION", "Invalid encoding name", fields[next].offset);
                }
                next++;
            }
            if (next < fields.length && fields[next].name === "standalone") {
                if (fields[next].value !== "yes" && fields[next].value !== "no") {
                    fail("XML_DECLARATION", "Invalid standalone value", fields[next].offset);
                }
                next++;
            }
            if (next !== fields.length) {
                fail("XML_DECLARATION", "Invalid, repeated, or out-of-order declaration attribute", fields[next].offset);
            }
        }

        function readPI(allowDeclaration) {
            var begin = pos;
            pos += 2;
            var target = readName();
            if (target.indexOf(":") >= 0) {
                fail("XML_PI", "A processing-instruction target must not contain a colon", begin + 2);
            }
            if (target.toLowerCase() === "xml") {
                if (!allowDeclaration || target !== "xml") {
                    fail("XML_DECLARATION", "XML declaration is permitted only at the beginning", begin);
                }
                readXMLDeclaration(begin);
                return;
            }
            if (!starts("?>") && !isSpace(xml.charAt(pos))) {
                fail("XML_PI", "Expected whitespace after processing-instruction target", pos);
            }
            var end = xml.indexOf("?>", pos);
            if (end < 0) fail("XML_PI", "Unterminated processing instruction", begin);
            validateCharacters(xml.substring(pos, end), pos);
            pos = end + 2;
        }

        function readDoctype() {
            var begin = pos;
            pos += 9;
            if (!skipSpace()) fail("XML_DOCTYPE", "Expected whitespace after DOCTYPE", begin);
            readName();
            var separated = skipSpace();
            if (starts("SYSTEM") || starts("PUBLIC")) {
                if (!separated) fail("XML_DOCTYPE", "Expected whitespace before external identifier");
                var kind = starts("SYSTEM") ? "SYSTEM" : "PUBLIC";
                pos += kind.length;
                if (!skipSpace()) fail("XML_DOCTYPE", "Expected whitespace after " + kind);
                var identifier = readQuoted(false, false);
                if (kind === "PUBLIC") {
                    if (!/^[ \r\nA-Za-z0-9\-'()+,.\/:=?;!*#@$_%]*$/.test(identifier)) {
                        fail("XML_DOCTYPE", "Invalid public identifier", begin);
                    }
                    if (!skipSpace()) fail("XML_DOCTYPE", "Expected a system identifier after PUBLIC identifier");
                    readQuoted(false, false);
                }
                notes.push("DOCTYPE external identifier ignored; no external resource was loaded.");
                skipSpace();
            }
            if (xml.charAt(pos) === "[") {
                pos++;
                while (true) {
                    skipSpace();
                    if (xml.charAt(pos) === "]") {
                        pos++;
                        break;
                    }
                    if (starts("<!--")) {
                        readComment();
                    } else if (starts("<?")) {
                        readPI(false);
                    } else if (starts("<!ENTITY") || xml.charAt(pos) === "%") {
                        fail("XML_DTD_ENTITY", "Internal and parameter entity declarations are not supported");
                    } else {
                        fail("XML_DTD_SUBSET", "Internal DTD declarations are not supported");
                    }
                }
                skipSpace();
            }
            if (xml.charAt(pos) !== ">") fail("XML_DOCTYPE", "Expected the end of DOCTYPE", pos);
            pos++;
        }

        function resolvePrefix(scope, prefix, offset) {
            var frame = scope;
            var key = "$" + prefix;
            while (frame) {
                if (has(frame.bindings, key)) return frame.bindings[key];
                frame = frame.parent;
            }
            if (prefix === "") return "";
            fail("XML_NAMESPACE", "Unbound namespace prefix " + prefix, offset);
        }

        function declareNamespace(scope, prefix, uri, offset) {
            if (prefix === "xmlns" || uri === XMLNS_NS) {
                fail("XML_NAMESPACE", "The xmlns namespace is reserved", offset);
            }
            if (prefix === "xml") {
                if (uri !== XML_NS) fail("XML_NAMESPACE", "The xml prefix has a fixed namespace", offset);
            } else if (uri === XML_NS) {
                fail("XML_NAMESPACE", "Only the xml prefix may bind the XML namespace", offset);
            }
            if (prefix !== "" && uri === "") {
                fail("XML_NAMESPACE", "A namespace prefix cannot be bound to an empty URI", offset);
            }
            scope.bindings["$" + prefix] = uri;
        }

        function readElement(parentScope, depth, parentPath, siblings) {
            if (depth > MAX_DEPTH) fail("XML_DEPTH_LIMIT", "Element nesting exceeds " + MAX_DEPTH);
            var begin = pos;
            reserveNode(begin);
            pos++;
            var raw = readName();
            var name = splitQName(raw, begin + 1);
            var siblingKey = "$" + raw;
            var ordinal = has(siblings, siblingKey) ? siblings[siblingKey] + 1 : 1;
            siblings[siblingKey] = ordinal;
            var path = parentPath + "/" + raw + "[" + ordinal + "]";
            currentPath = path;
            if (name.prefix === "xmlns") fail("XML_NAMESPACE", "xmlns cannot be an element prefix", begin, path);
            var attributes = [];
            var rawAttributes = {};
            var selfClosing = false;
            while (true) {
                var separated = skipSpace();
                if (starts("/>")) {
                    pos += 2;
                    selfClosing = true;
                    break;
                }
                if (xml.charAt(pos) === ">") {
                    pos++;
                    break;
                }
                if (!separated) fail("XML_ATTRIBUTE", "Expected whitespace before an attribute");
                var attrOffset = pos;
                var attrRaw = readName();
                var attrName = splitQName(attrRaw, attrOffset);
                if (has(rawAttributes, "$" + attrRaw)) {
                    fail("XML_DUPLICATE_ATTRIBUTE", "Repeated attribute " + attrRaw, attrOffset);
                }
                rawAttributes["$" + attrRaw] = true;
                reserveNode(attrOffset);
                skipSpace();
                if (xml.charAt(pos) !== "=") fail("XML_ATTRIBUTE", "Expected = after " + attrRaw);
                pos++;
                skipSpace();
                attributes.push({
                    qname: attrRaw,
                    name: attrName.name,
                    prefix: attrName.prefix,
                    value: readQuoted(true, true),
                    offset: attrOffset
                });
            }
            var scope = { bindings: {}, parent: parentScope };
            var i;
            for (i = 0; i < attributes.length; i++) {
                var declaration = attributes[i];
                if (declaration.qname === "xmlns") {
                    declareNamespace(scope, "", declaration.value, declaration.offset);
                } else if (declaration.prefix === "xmlns") {
                    declareNamespace(scope, declaration.name, declaration.value, declaration.offset);
                }
            }
            var node = {
                name: name.name,
                qname: raw,
                ns: resolvePrefix(scope, name.prefix, begin),
                attrs: {},
                attributeList: [],
                children: [],
                offset: begin,
                path: path
            };
            var expandedAttributes = {};
            for (i = 0; i < attributes.length; i++) {
                var attribute = attributes[i];
                var declarationAttribute = attribute.qname === "xmlns" || attribute.prefix === "xmlns";
                var attributeNS = declarationAttribute ? XMLNS_NS :
                    (attribute.prefix === "" ? "" : resolvePrefix(scope, attribute.prefix, attribute.offset));
                var expandedKey = "$" + attributeNS + "|" + attribute.name;
                if (has(expandedAttributes, expandedKey)) {
                    fail("XML_DUPLICATE_ATTRIBUTE", "Repeated expanded attribute name " + attribute.qname, attribute.offset);
                }
                expandedAttributes[expandedKey] = true;
                node.attributeList.push({
                    name: attribute.name,
                    qname: attribute.qname,
                    ns: attributeNS,
                    value: attribute.value,
                    offset: attribute.offset
                });
                if (!declarationAttribute && attribute.prefix === "") {
                    node.attrs["$" + attribute.name] = attribute.value;
                } else if (attribute.prefix === "xml" && attribute.name === "space") {
                    node.attrs["$xml:space"] = attribute.value;
                }
            }
            if (selfClosing) return node;
            var childCounts = {};
            var textCount = 0;

            function addText(value, offset) {
                if (value === "") return;
                reserveNode(offset);
                textCount++;
                node.children.push({ name: "#text", text: value, offset: offset, path: path + "/#text[" + textCount + "]" });
            }

            while (pos < xml.length) {
                currentPath = path;
                if (starts("</")) {
                    var closingOffset = pos;
                    pos += 2;
                    var closeName = readName();
                    splitQName(closeName, closingOffset + 2);
                    skipSpace();
                    if (xml.charAt(pos) !== ">") fail("XML_CLOSE_TAG", "Expected > after closing name " + closeName);
                    pos++;
                    if (closeName !== raw) {
                        fail("XML_TAG_MISMATCH", "Expected </" + raw + ">, found </" + closeName + ">", closingOffset);
                    }
                    return node;
                }
                if (starts("<!--")) {
                    readComment();
                } else if (starts("<?")) {
                    readPI(false);
                } else if (starts("<![CDATA[")) {
                    var cdataOffset = pos + 9;
                    var cdataEnd = xml.indexOf("]]>", cdataOffset);
                    if (cdataEnd < 0) fail("XML_CDATA", "Unterminated CDATA section", pos);
                    var cdata = xml.substring(cdataOffset, cdataEnd);
                    validateCharacters(cdata, cdataOffset);
                    addText(normalizeLiteral(cdata, false), cdataOffset);
                    pos = cdataEnd + 3;
                } else if (starts("<!")) {
                    fail("XML_DECLARATION", "Declaration is not permitted inside an element");
                } else if (xml.charAt(pos) === "<") {
                    node.children.push(readElement(scope, depth + 1, path, childCounts));
                } else {
                    var textOffset = pos;
                    var textEnd = xml.indexOf("<", pos);
                    if (textEnd < 0) textEnd = xml.length;
                    var rawText = xml.substring(pos, textEnd);
                    var cdataClose = rawText.indexOf("]]>");
                    if (cdataClose >= 0) fail("XML_TEXT", "]]> is not permitted in ordinary text", pos + cdataClose);
                    addText(decodeEntities(rawText, textOffset), textOffset);
                    pos = textEnd;
                }
            }
            fail("XML_CLOSE_TAG", "Missing closing tag </" + raw + ">", begin, path);
        }

        try {
            if (typeof xml !== "string") fail("XML_INPUT", "Input must be a string", 0, "/");
            if (xml.length > MAX_INPUT) fail("XML_INPUT_LIMIT", "Input exceeds " + MAX_INPUT + " UTF-16 code units", 0, "/");
            if (xml.charCodeAt(0) === 0xFEFF) pos++;
            var initialPosition = pos;
            var doctypeSeen = false;
            while (pos < xml.length) {
                skipSpace();
                if (starts("<!--")) {
                    readComment();
                } else if (starts("<?")) {
                    readPI(pos === initialPosition);
                } else if (starts("<!DOCTYPE")) {
                    if (doctypeSeen) fail("XML_DOCTYPE", "Only one DOCTYPE is permitted");
                    readDoctype();
                    doctypeSeen = true;
                } else {
                    break;
                }
            }
            if (xml.charAt(pos) !== "<" || starts("</") || starts("<!")) {
                fail("XML_ROOT", "Expected one root element", pos, "/");
            }
            var initialScope = { bindings: { "$xml": XML_NS }, parent: null };
            var root = readElement(initialScope, 1, "", {});
            currentPath = "/";
            while (pos < xml.length) {
                skipSpace();
                if (starts("<!--")) {
                    readComment();
                } else if (starts("<?")) {
                    readPI(false);
                } else {
                    break;
                }
            }
            if (pos !== xml.length) fail("XML_TRAILING_CONTENT", "Unexpected content after the root element", pos, "/");
            return { ok: true, node: root, notes: notes };
        } catch (error) {
            if (error && error.mtXmlCode) {
                return { ok: false, code: error.mtXmlCode, reason: error.message,
                    path: error.mtXmlPath, offset: error.mtXmlOffset, notes: notes };
            }
            return {
                ok: false,
                code: "XML_INTERNAL_ERROR",
                reason: "XML_INTERNAL_ERROR: " + String(error),
                path: currentPath || "/",
                offset: pos,
                notes: notes
            };
        }
    }

    // ===== render_core.js =====
    /*
     * MathML policy and linear text renderer for MT-Replacer.
     * Output protocol: <b>, <i>, <up>, <down>.
     * The entire formula is prepared and validated before the host changes it.
     */
    function unsafeTextReason(text) {
        // Keep plain and typographic spaces. Control characters and the InDesign object marker
        // cannot be emitted as part of a one-line formula.
        var match = /[\u0000-\u001F\u007F-\u009F\u2028\u2029\uFFFC]/.exec(text);
        return match ? "Control or object marker U+" +
            ("000" + match[0].charCodeAt(0).toString(16).toUpperCase()).slice(-4) +
            " cannot be inserted as formula text" : "";
    }

    function convertMathML(xml, direct) {
        var parsed = parseXMLMathML(xml);
        if (!parsed.ok) {
            return { ok: false, text: "", stage: "xml", code: parsed.code, reason: parsed.reason,
                path: parsed.path, offset: parsed.offset, notes: parsed.notes };
        }
        var notes = parsed.notes || [], noted = {};
        for (var ni = 0; ni < notes.length; ni++) noted["$" + notes[ni]] = true;
        var MATH_NS = "http://www.w3.org/1998/Math/MathML";
        var own = Object.prototype.hasOwnProperty;
        var outputLimit = 1024 * 1024;
        // Every largeop entry in MathML 3 Appendix C, including the integral families.
        var largeOperators = "\u220F\u2210\u2211\u222B\u222C\u222D\u222E\u222F\u2230\u2231\u2232\u2233\u22C0\u22C1\u22C2\u22C3\u2A00\u2A01\u2A02\u2A03\u2A04\u2A05\u2A06\u2A07\u2A08\u2A09\u2A0A\u2A0B\u2A0C\u2A0D\u2A0E\u2A0F\u2A10\u2A11\u2A12\u2A13\u2A14\u2A15\u2A16\u2A17\u2A18\u2A19\u2A1A\u2A1B\u2A1C\u2AFC\u2AFF";
        var limitNames = {
            "$lim": true, "$liminf": true, "$limsup": true, "$lim inf": true, "$lim sup": true,
            "$inf": true, "$sup": true, "$essinf": true, "$esssup": true,
            "$min": true, "$max": true, "$argmin": true, "$argmax": true,
            "$arg min": true, "$arg max": true, "$injlim": true, "$projlim": true,
            "$inj lim": true, "$proj lim": true, "$plim": true
        };
        // Unicode 15.0.0 compatibility <super>/<sub> character mappings.
        // An empty target preserves the glyph of an ordinal, service/brand sign, or Kanbun mark.
        var superChars = {
            "\u00AA": "", "\u00B2": "\u0032", "\u00B3": "\u0033", "\u00B9": "\u0031",
            "\u00BA": "",
            "\u02B0": "\u0068", "\u02B1": "\u0266", "\u02B2": "\u006A", "\u02B3": "\u0072",
            "\u02B4": "\u0279", "\u02B5": "\u027B", "\u02B6": "\u0281", "\u02B7": "\u0077",
            "\u02B8": "\u0079", "\u02E0": "\u0263", "\u02E1": "\u006C", "\u02E2": "\u0073",
            "\u02E3": "\u0078", "\u02E4": "\u0295",
            "\u10FC": "\u10DC",
            "\u1D2C": "\u0041", "\u1D2D": "\u00C6", "\u1D2E": "\u0042", "\u1D30": "\u0044",
            "\u1D31": "\u0045", "\u1D32": "\u018E", "\u1D33": "\u0047", "\u1D34": "\u0048",
            "\u1D35": "\u0049", "\u1D36": "\u004A", "\u1D37": "\u004B", "\u1D38": "\u004C",
            "\u1D39": "\u004D", "\u1D3A": "\u004E", "\u1D3C": "\u004F", "\u1D3D": "\u0222",
            "\u1D3E": "\u0050", "\u1D3F": "\u0052", "\u1D40": "\u0054", "\u1D41": "\u0055",
            "\u1D42": "\u0057", "\u1D43": "\u0061", "\u1D44": "\u0250", "\u1D45": "\u0251",
            "\u1D46": "\u1D02", "\u1D47": "\u0062", "\u1D48": "\u0064", "\u1D49": "\u0065",
            "\u1D4A": "\u0259", "\u1D4B": "\u025B", "\u1D4C": "\u025C", "\u1D4D": "\u0067",
            "\u1D4F": "\u006B", "\u1D50": "\u006D", "\u1D51": "\u014B", "\u1D52": "\u006F",
            "\u1D53": "\u0254", "\u1D54": "\u1D16", "\u1D55": "\u1D17", "\u1D56": "\u0070",
            "\u1D57": "\u0074", "\u1D58": "\u0075", "\u1D59": "\u1D1D", "\u1D5A": "\u026F",
            "\u1D5B": "\u0076", "\u1D5C": "\u1D25", "\u1D5D": "\u03B2", "\u1D5E": "\u03B3",
            "\u1D5F": "\u03B4", "\u1D60": "\u03C6", "\u1D61": "\u03C7", "\u1D78": "\u043D",
            "\u1D9B": "\u0252", "\u1D9C": "\u0063", "\u1D9D": "\u0255", "\u1D9E": "\u00F0",
            "\u1D9F": "\u025C", "\u1DA0": "\u0066", "\u1DA1": "\u025F", "\u1DA2": "\u0261",
            "\u1DA3": "\u0265", "\u1DA4": "\u0268", "\u1DA5": "\u0269", "\u1DA6": "\u026A",
            "\u1DA7": "\u1D7B", "\u1DA8": "\u029D", "\u1DA9": "\u026D", "\u1DAA": "\u1D85",
            "\u1DAB": "\u029F", "\u1DAC": "\u0271", "\u1DAD": "\u0270", "\u1DAE": "\u0272",
            "\u1DAF": "\u0273", "\u1DB0": "\u0274", "\u1DB1": "\u0275", "\u1DB2": "\u0278",
            "\u1DB3": "\u0282", "\u1DB4": "\u0283", "\u1DB5": "\u01AB", "\u1DB6": "\u0289",
            "\u1DB7": "\u028A", "\u1DB8": "\u1D1C", "\u1DB9": "\u028B", "\u1DBA": "\u028C",
            "\u1DBB": "\u007A", "\u1DBC": "\u0290", "\u1DBD": "\u0291", "\u1DBE": "\u0292",
            "\u1DBF": "\u03B8",
            "\u2070": "\u0030", "\u2071": "\u0069", "\u2074": "\u0034", "\u2075": "\u0035",
            "\u2076": "\u0036", "\u2077": "\u0037", "\u2078": "\u0038", "\u2079": "\u0039",
            "\u207A": "\u002B", "\u207B": "\u2212", "\u207C": "\u003D", "\u207D": "\u0028",
            "\u207E": "\u0029", "\u207F": "\u006E",
            "\u2120": "", "\u2122": "",
            "\u2C7D": "\u0056",
            "\u2D6F": "\u2D61",
            "\u3192": "", "\u3193": "", "\u3194": "", "\u3195": "",
            "\u3196": "", "\u3197": "", "\u3198": "", "\u3199": "",
            "\u319A": "", "\u319B": "", "\u319C": "", "\u319D": "",
            "\u319E": "", "\u319F": "",
            "\uA69C": "\u044A", "\uA69D": "\u044C",
            "\uA770": "\uA76F", "\uA7F2": "\u0043", "\uA7F3": "\u0046", "\uA7F4": "\u0051",
            "\uA7F8": "\u0126", "\uA7F9": "\u0153",
            "\uAB5C": "\uA727", "\uAB5D": "\uAB37", "\uAB5E": "\u026B", "\uAB5F": "\uAB52",
            "\uAB69": "\u028D",
            "\uD801\uDF81": "\u02D0", "\uD801\uDF82": "\u02D1", "\uD801\uDF83": "\u00E6", "\uD801\uDF84": "\u0299",
            "\uD801\uDF85": "\u0253", "\uD801\uDF87": "\u02A3", "\uD801\uDF88": "\uAB66", "\uD801\uDF89": "\u02A5",
            "\uD801\uDF8A": "\u02A4", "\uD801\uDF8B": "\u0256", "\uD801\uDF8C": "\u0257", "\uD801\uDF8D": "\u1D91",
            "\uD801\uDF8E": "\u0258", "\uD801\uDF8F": "\u025E", "\uD801\uDF90": "\u02A9", "\uD801\uDF91": "\u0264",
            "\uD801\uDF92": "\u0262", "\uD801\uDF93": "\u0260", "\uD801\uDF94": "\u029B", "\uD801\uDF95": "\u0127",
            "\uD801\uDF96": "\u029C", "\uD801\uDF97": "\u0267", "\uD801\uDF98": "\u0284", "\uD801\uDF99": "\u02AA",
            "\uD801\uDF9A": "\u02AB", "\uD801\uDF9B": "\u026C", "\uD801\uDF9C": "\uD837\uDF04", "\uD801\uDF9D": "\uA78E",
            "\uD801\uDF9E": "\u026E", "\uD801\uDF9F": "\uD837\uDF05", "\uD801\uDFA0": "\u028E", "\uD801\uDFA1": "\uD837\uDF06",
            "\uD801\uDFA2": "\u00F8", "\uD801\uDFA3": "\u0276", "\uD801\uDFA4": "\u0277", "\uD801\uDFA5": "\u0071",
            "\uD801\uDFA6": "\u027A", "\uD801\uDFA7": "\uD837\uDF08", "\uD801\uDFA8": "\u027D", "\uD801\uDFA9": "\u027E",
            "\uD801\uDFAA": "\u0280", "\uD801\uDFAB": "\u02A8", "\uD801\uDFAC": "\u02A6", "\uD801\uDFAD": "\uAB67",
            "\uD801\uDFAE": "\u02A7", "\uD801\uDFAF": "\u0288", "\uD801\uDFB0": "\u2C71", "\uD801\uDFB2": "\u028F",
            "\uD801\uDFB3": "\u02A1", "\uD801\uDFB4": "\u02A2", "\uD801\uDFB5": "\u0298", "\uD801\uDFB6": "\u01C0",
            "\uD801\uDFB7": "\u01C1", "\uD801\uDFB8": "\u01C2", "\uD801\uDFB9": "\uD837\uDF0A", "\uD801\uDFBA": "\uD837\uDF1E",
            "\uD838\uDC30": "\u0430", "\uD838\uDC31": "\u0431", "\uD838\uDC32": "\u0432", "\uD838\uDC33": "\u0433",
            "\uD838\uDC34": "\u0434", "\uD838\uDC35": "\u0435", "\uD838\uDC36": "\u0436", "\uD838\uDC37": "\u0437",
            "\uD838\uDC38": "\u0438", "\uD838\uDC39": "\u043A", "\uD838\uDC3A": "\u043B", "\uD838\uDC3B": "\u043C",
            "\uD838\uDC3C": "\u043E", "\uD838\uDC3D": "\u043F", "\uD838\uDC3E": "\u0440", "\uD838\uDC3F": "\u0441",
            "\uD838\uDC40": "\u0442", "\uD838\uDC41": "\u0443", "\uD838\uDC42": "\u0444", "\uD838\uDC43": "\u0445",
            "\uD838\uDC44": "\u0446", "\uD838\uDC45": "\u0447", "\uD838\uDC46": "\u0448", "\uD838\uDC47": "\u044B",
            "\uD838\uDC48": "\u044D", "\uD838\uDC49": "\u044E", "\uD838\uDC4A": "\uA689", "\uD838\uDC4B": "\u04D9",
            "\uD838\uDC4C": "\u0456", "\uD838\uDC4D": "\u0458", "\uD838\uDC4E": "\u04E9", "\uD838\uDC4F": "\u04AF",
            "\uD838\uDC50": "\u04CF", "\uD838\uDC6B": "\u04AB", "\uD838\uDC6C": "\uA651", "\uD838\uDC6D": "\u04B1",
            "\uD83C\uDD6A": "", "\uD83C\uDD6B": "", "\uD83C\uDD6C": ""
        };
        var subChars = {
            "\u1D62": "\u0069", "\u1D63": "\u0072", "\u1D64": "\u0075", "\u1D65": "\u0076",
            "\u1D66": "\u03B2", "\u1D67": "\u03B3", "\u1D68": "\u03C1", "\u1D69": "\u03C6",
            "\u1D6A": "\u03C7",
            "\u2080": "\u0030", "\u2081": "\u0031", "\u2082": "\u0032", "\u2083": "\u0033",
            "\u2084": "\u0034", "\u2085": "\u0035", "\u2086": "\u0036", "\u2087": "\u0037",
            "\u2088": "\u0038", "\u2089": "\u0039", "\u208A": "\u002B", "\u208B": "\u2212",
            "\u208C": "\u003D", "\u208D": "\u0028", "\u208E": "\u0029", "\u2090": "\u0061",
            "\u2091": "\u0065", "\u2092": "\u006F", "\u2093": "\u0078", "\u2094": "\u0259",
            "\u2095": "\u0068", "\u2096": "\u006B", "\u2097": "\u006C", "\u2098": "\u006D",
            "\u2099": "\u006E", "\u209A": "\u0070", "\u209B": "\u0073", "\u209C": "\u0074",
            "\u2C7C": "\u006A",
            "\uD838\uDC51": "\u0430", "\uD838\uDC52": "\u0431", "\uD838\uDC53": "\u0432", "\uD838\uDC54": "\u0433",
            "\uD838\uDC55": "\u0434", "\uD838\uDC56": "\u0435", "\uD838\uDC57": "\u0436", "\uD838\uDC58": "\u0437",
            "\uD838\uDC59": "\u0438", "\uD838\uDC5A": "\u043A", "\uD838\uDC5B": "\u043B", "\uD838\uDC5C": "\u043E",
            "\uD838\uDC5D": "\u043F", "\uD838\uDC5E": "\u0441", "\uD838\uDC5F": "\u0443", "\uD838\uDC60": "\u0444",
            "\uD838\uDC61": "\u0445", "\uD838\uDC62": "\u0446", "\uD838\uDC63": "\u0447", "\uD838\uDC64": "\u0448",
            "\uD838\uDC65": "\u044A", "\uD838\uDC66": "\u044B", "\uD838\uDC67": "\u0491", "\uD838\uDC68": "\u0456",
            "\uD838\uDC69": "\u0455", "\uD838\uDC6A": "\u045F"
        };

        function has(o, k) { return own.call(o, k); }
        // Defaults supplied by math/mstyle have lexical scope. A value explicitly
        // set on an ordinary child overrides that child, not all its descendants.
        var defaultTargets = {
            "$linethickness": "|mfrac|", "$bevelled": "|mfrac|", "$open": "|mfenced|", "$close": "|mfenced|",
            "$separators": "|mfenced|",
            "$lquote": "|ms|", "$rquote": "|ms|",
            "$largeop": "|mo|", "$movablelimits": "|mo|",
            "$width": "|mspace|", "$linebreak": "|mspace|"
        };
        function attr(n, name, fallback) {
            var k = "$" + name;
            if (n.attrs && has(n.attrs, k)) return n.attrs[k];
            if (n.mtDefaults && has(n.mtDefaults, k) && has(defaultTargets, k) &&
                    defaultTargets[k].indexOf("|" + n.name + "|") >= 0) return n.mtDefaults[k];
            return fallback;
        }
        function prepareDefaults(n, inherited, xmlSpace) {
            if (n.name === "#text") return;
            var scoped = inherited, k;
            if ((n.ns === "" || n.ns === MATH_NS) && (n.name === "math" || n.name === "mstyle")) {
                scoped = {};
                for (k in inherited) if (has(inherited, k)) scoped[k] = inherited[k];
                for (k in defaultTargets) {
                    if (has(defaultTargets, k) && n.attrs && has(n.attrs, k)) scoped[k] = n.attrs[k];
                }
            }
            n.mtDefaults = scoped;
            // XML inheritance follows the source tree even when render() selects a
            // presentation child through an annotation-xml wrapper.
            n.mtXMLSpace = attr(n, "xml:space", xmlSpace);
            for (var i = 0; i < n.children.length; i++) prepareDefaults(n.children[i], scoped, n.mtXMLSpace);
        }
        function trim(s) { return String(s).replace(/^\s+|\s+$/g, ""); }
        function key(s) { return trim(s).replace(/\s+/g, " ").toLowerCase(); }
        function whitespace(s) { return /^[\s\u200B\u2060\u2061\u2062\u2063\u2064]*$/.test(s); }
        function xmlWhitespace(s) { return /^[ \t\r\n]*$/.test(s); }
        function note(s) {
            var k = "$" + s;
            if (has(noted, k)) return;
            noted[k] = true;
            notes.push(s);
        }
        function refuse(n, code, message) {
            var e = new Error(code + ": " + message);
            e.mtPolicy = true;
            e.mtCode = code;
            e.mtPath = n && n.path ? n.path : "/";
            if (n && typeof n.offset === "number") e.mtOffset = n.offset;
            throw e;
        }
        function checkNamespace(n) {
            if (n.ns !== "" && n.ns !== MATH_NS) {
                refuse(n, "FOREIGN_NAMESPACE", "Unsupported element namespace: " + n.ns);
            }
        }
        function children(n) {
            var out = [];
            for (var i = 0; i < n.children.length; i++) {
                var ch = n.children[i];
                if (ch.name === "#text") {
                    if (!whitespace(ch.text)) refuse(ch, "CONTAINER_TEXT", "Text must be inside a token element");
                } else out.push(ch);
            }
            return out;
        }
        function requireCount(n, count) {
            var a = children(n);
            if (a.length !== count) refuse(n, "ARGUMENT_COUNT", n.name + " requires " + count + " children");
            return a;
        }
        function tokenText(n) {
            var s = "";
            for (var i = 0; i < n.children.length; i++) {
                if (n.children[i].name !== "#text") refuse(n.children[i], "TOKEN_CHILD", "Element inside " + n.name);
                s += n.children[i].text;
            }
            return s;
        }
        function codepointLength(s) {
            // Canonically decomposed letters can still form one identifier letter.
            // This changes only classification, never the original output text.
            s = orthographicCheckText(s);
            var count = 0;
            for (var i = 0; i < s.length; i++, count++) {
                var c = s.charCodeAt(i);
                if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) i++;
            }
            return count;
        }
        function isUpright(s) {
            var k = key(s);
            if (MT_UPRIGHT_WORDS["$" + k] === true) return true;
            for (var i = 0; i < MT_EXTRA_UPRIGHT_WORDS.length; i++) {
                if (key(MT_EXTRA_UPRIGHT_WORDS[i]) === k) return true;
            }
            return false;
        }
        var appearanceAttrs = ["style", "fontfamily", "fontsize", "mathsize", "mathcolor",
            "mathbackground", "color", "background", "scriptlevel", "displaystyle",
            "scriptsizemultiplier", "scriptminsize", "lspace", "rspace", "stretchy",
            "symmetric", "maxsize", "minsize", "subscriptshift", "superscriptshift",
            "numalign", "denomalign", "height", "depth"];
        function noteAppearance(n, variant, weight) {
            if (variant !== null && variant !== "normal" && variant !== "italic" &&
                    variant !== "bold" && variant !== "bold-italic") {
                note("Additional mathvariant styling uses the destination text style.");
            }
            var unsupported = weight !== null && weight !== "bold" && weight !== "normal";
            for (var i = 0; !unsupported && i < appearanceAttrs.length; i++) {
                unsupported = n.attrs && has(n.attrs, "$" + appearanceAttrs[i]);
            }
            if (unsupported) {
                note("Source font/color/size/layout properties not encoded by the text protocol use the destination text style or linear geometry.");
            }
        }
        function checkInlineVisibility(n) {
            var css = attr(n, "style", "");
            if (!css || !/(?:none|hidden)/i.test(css)) return;
            // Only read literal declarations at the top level of the inline style.
            // Quoted values, escapes, comments and nested CSS blocks cannot start one.
            var tokens = /\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\])*(?:"|$)|'(?:\\[\s\S]|[^'\\])*(?:'|$)|\\[\s\S]|[()[\]{};]|[^"'\\\/()[\]{};]+|[\s\S]/g;
            var declaration = [], blocks = [], declarations = {}, match;
            function finish() {
                var s = declaration.join("").replace(/[ \t\r\n\f]+/g, " ").toLowerCase();
                declaration = [];
                var field = /^ *(display|visibility|all) *: *([a-z][a-z -]*?)( *! *important)? *$/.exec(s);
                if (!field) return;
                var prop = field[1], value = field[2].replace(/ +$/, "");
                var priority = field[3] ? 2 : 1;
                var reset = /^(initial|inherit|unset|revert|revert-layer)$/.test(value);
                function record(name, hidden) {
                    if (!declarations[name] || priority >= declarations[name].priority) {
                        declarations[name] = { priority: priority, hidden: hidden };
                    }
                }
                if (prop === "all" && reset) {
                    record("display", false);
                    record("visibility", false);
                } else if (prop === "visibility" && (reset || /^(visible|hidden)$/.test(value))) {
                    record(prop, value === "hidden");
                } else if (prop === "display" && (reset || /^(none|contents|block|inline|run-in|flow|flow-root|flex|grid|math|table|ruby|list-item|inline-(block|flex|grid|table)|table-(row|cell|column|caption|row-group|column-group|header-group|footer-group)|ruby-(base|text|base-container|text-container)|(block|inline|run-in) (flow|flow-root|flex|grid|math|table|ruby))$/.test(value))) {
                    record(prop, value === "none");
                }
            }
            while ((match = tokens.exec(css)) !== null) {
                var token = match[0], head = token.charAt(0);
                if (head === "(" || head === "[" || head === "{") {
                    if (!blocks.length) declaration.push("?");
                    blocks.push(head === "(" ? ")" : (head === "[" ? "]" : "}"));
                } else if (blocks.length) {
                    if (token === blocks[blocks.length - 1]) blocks.pop();
                } else if (token === ";") finish();
                else if (token.substr(0, 2) === "/*") declaration.push(" ");
                else declaration.push(head === '"' || head === "'" || head === "\\" ? "?" : token);
            }
            finish();
            if ((declarations.display && declarations.display.hidden) ||
                    (declarations.visibility && declarations.visibility.hidden)) {
                refuse(n, "HIDDEN_CONTENT", "An inline style explicitly hides displayed formula content");
            }
        }
        function enumAttribute(n, name) {
            var value = attr(n, name, null);
            if (value === null) return null;
            var token = value.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "");
            // Only the schema enum is whitespace-normalized. Keep legacy oblique
            // support for its existing exact spelling.
            return name === "fontstyle" && token !== "normal" && token !== "italic" ? value : token;
        }
        function style(n, parent) {
            checkInlineVisibility(n);
            var v = enumAttribute(n, "mathvariant");
            var f = enumAttribute(n, "fontstyle");
            var weight = enumAttribute(n, "fontweight");
            noteAppearance(n, v, weight);
            var out = {
                depth: parent.depth,
                italic: parent.italic,
                bold: parent.bold,
                preserve: n.mtXMLSpace,
                token: parent.token
            };
            if (v !== null) {
                out.italic = v === "italic" || v === "bold-italic" || v === "sans-serif-italic" ||
                    v === "sans-serif-bold-italic";
                out.bold = v === "bold" || v === "bold-italic" || v === "bold-fraktur" ||
                    v === "bold-script" || v === "bold-sans-serif" || v === "sans-serif-bold-italic";
            } else {
                if (f === "italic" || f === "oblique") out.italic = true;
                else if (f === "normal") out.italic = false;
                if (weight === "bold" || weight === "normal") out.bold = weight === "bold";
            }
            return out;
        }
        function shiftedContext(c) {
            return { depth: c.depth + 1, italic: c.italic, bold: c.bold, preserve: c.preserve, token: c.token };
        }
        function run(text, italic, level, intrinsic, node, bold) {
            return { kind: "text", text: text, italic: !!italic, bold: !!bold, level: level || 0,
                intrinsic: !!intrinsic, owner: node ? (node.scriptOwner || node.path || "/") : "/",
                explicitIndex: false, path: node && node.path ? node.path : "/", offset: node && node.offset };
        }
        function fragment(runs, kind, scripted, value) {
            return { runs: runs || [], kind: kind || "atom", scripted: !!scripted, value: value || "" };
        }
        function empty() { return fragment([], "space", false, ""); }
        function plain(text, node) { return fragment([run(text, false, 0, false, node)], whitespace(text) ? "space" : "atom", false, text); }
        function meaningful(f) {
            for (var i = 0; i < f.runs.length; i++) {
                if (f.runs[i].kind === "text" && !invisibleIndexText.test(f.runs[i].text)) return true;
            }
            return false;
        }
        function append(a, b) {
            for (var i = 0; i < b.length; i++) a.push(b[i]);
        }
        function group(f, n) {
            if (f.kind === "group") return f;
            var opening = run("(", false, 0, false, n);
            var closing = run(")", false, 0, false, n);
            opening.generatedFence = true;
            closing.generatedFence = true;
            closing.attachable = true;
            var a = [opening];
            append(a, f.runs);
            a.push(closing);
            var grouped = fragment(a, "group", f.scripted, "");
            grouped.mathOperand = f.mathOperand;
            return grouped;
        }
        function primeOnly(s) { return s !== "" && /^[\u2032-\u2037\u2057']+$/.test(s); }
        function isPrime(ch) { return primeOnly(ch); }
        function pointAt(s, i) {
            var ch = s.charAt(i), cp = s.charCodeAt(i);
            if (cp >= 0xD800 && cp <= 0xDBFF && i + 1 < s.length) ch += s.charAt(i + 1);
            return ch;
        }
        // Default-ignorable code points and spaces are not visible index bases.
        // These checks do not remove them from the formula or change its layout.
        var indexInvisiblePattern = /[\s\u00AD\u034F\u061C\u115F-\u1160\u17B4-\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFF8]|\uD82F[\uDCA0-\uDCA3]|\uD834[\uDD73-\uDD7A]|[\uDB40-\uDB43][\uDC00-\uDFFF]/.source;
        var invisibleIndexGlyph = new RegExp("^(?:" + indexInvisiblePattern + ")$");
        var invisibleIndexText = new RegExp("^(?:" + indexInvisiblePattern + ")*$");
        function indexBaseEdges(s) {
            var start = 0, end = s.length;
            while (start < end) {
                var glyph = pointAt(s, start);
                if (!invisibleIndexGlyph.test(glyph)) break;
                start += glyph.length;
            }
            while (end > start) {
                var prev = end - 1, low = s.charCodeAt(prev);
                if (low >= 0xDC00 && low <= 0xDFFF && prev > start) prev--;
                if (!invisibleIndexGlyph.test(s.substring(prev, end))) break;
                end = prev;
            }
            return s.substring(start, end);
        }
        function visibleIndexBase(f) {
            for (var i = 0; i < f.runs.length; i++) {
                var r = f.runs[i];
                if (r.kind === "text" && r.level === 0 && !r.generatedFence && !invisibleIndexText.test(r.text)) return true;
            }
            return false;
        }
        function limitText(s) {
            s = indexBaseEdges(s);
            if (limitNames["$" + key(s)] === true) return true;
            if (s === "") return false;
            for (var i = 0; i < s.length; i++) {
                if (largeOperators.indexOf(s.charAt(i)) < 0) return false;
            }
            return true;
        }
        function declaredLimit(n) {
            var outerXMLSpace = /^[ \t\r\n]+|[ \t\r\n]+$/g;
            return n.name === "mo" && (attr(n, "largeop", "false").replace(outerXMLSpace, "") === "true" ||
                attr(n, "movablelimits", "false").replace(outerXMLSpace, "") === "true");
        }
        function fenceText(s) {
            return /^[()\[\]{}\u27E8\u27E9\u230A\u230B\u2308\u2309|\u2016\u2225]+$/.test(trim(s));
        }
        function closingFenceText(s) {
            return /^[)\]}\u27E9\u230B\u2309|\u2016\u2225]+$/.test(trim(s));
        }
        function intrinsicIndexLevel(ch) {
            if (typeof superChars[ch] !== "undefined") return 1;
            if (typeof subChars[ch] !== "undefined") return -1;
            return 0;
        }
        function terminalBase(s) {
            // A loose Unicode index attaches to the last visible base, not to the
            // classification of the entire preceding composite text token.
            s = trim(s);
            if (s === "") return false;
            var i = s.length - 1, cp = s.charCodeAt(i);
            if (cp >= 0xDC00 && cp <= 0xDFFF && i > 0) i--;
            var ch = s.substring(i);
            if (closingFenceText(ch)) return true;
            return !/^[([{"+,;:\-\u2212\/\\\u00D7\u00F7*%=<>\u2264\u2265\u00B1\u2213\u00B7\u22C5\u222A\u2229\u2227\u2228\u2190-\u21FF\u27E8\u230A\u2308]$/.test(ch);
        }
        function atomicToken(s) {
            if (s === "" || whitespace(s)) return false;
            // Keep numeric literals and ordinary identifiers atomic. An unfamiliar
            // composite token is grouped, rather than guessed to contain no operator.
            if (/^[0-9]+(?:[.,][0-9]+)?(?:[eE][+-]?[0-9]+)?$/.test(s)) return true;
            if (codepointLength(s) === 1) return !/[+\-\u2212\/\u00D7\u00F7*=<>\u2264\u2265\u00B1\u2213\s]/.test(s);
            for (var i = 0; i < s.length; i++) {
                var ch = pointAt(s, i), cp = s.charCodeAt(i);
                if (ch.length === 2) {
                    cp = 0x10000 + (cp - 0xD800) * 1024 + s.charCodeAt(i + 1) - 0xDC00;
                    i++;
                }
                if (intrinsicIndexLevel(ch) !== 0 || isPrime(ch)) continue;
                if ((cp >= 0x30 && cp <= 0x39) || (cp >= 0x41 && cp <= 0x5A) ||
                        (cp >= 0x61 && cp <= 0x7A) || cp === 0x5F ||
                        (cp >= 0xC0 && cp <= 0x2AF && cp !== 0xD7 && cp !== 0xF7) ||
                        (cp >= 0x300 && cp <= 0x36F) ||
                        (cp >= 0x370 && cp <= 0x52F && cp !== 0x37E && cp !== 0x387) ||
                        (cp >= 0x1D400 && cp <= 0x1D7FF) ||
                        (cp >= 0x3400 && cp <= 0x9FFF) || (cp >= 0xAC00 && cp <= 0xD7A3)) continue;
                return false;
            }
            return true;
        }
        function markLimitEdges(f) {
            var first = null, last = null, candidate = null;
            for (var i = 0; i < f.runs.length; i++) {
                var r = f.runs[i];
                if (r.kind !== "text" || invisibleIndexText.test(r.text)) continue;
                if (first === null) first = r;
                last = r;
                if (r.level !== 0) return f;
                if (r.limitOrigin) {
                    if (candidate !== null) return f;
                    candidate = r;
                } else if (!fenceText(indexBaseEdges(r.text))) return f;
            }
            if (candidate !== null) {
                f.limitBase = true;
                first.limitOperator = true;
                last.limitOperator = true;
            }
            return f;
        }
        var openingFences = {"(": ")", "[": "]", "{": "}", "\u27E8": "\u27E9",
            "\u230A": "\u230B", "\u2308": "\u2309"};
        function isClosingFence(glyph) {
            // ExtendScript did not reliably recognize the closing bracket character class.
            return typeof glyph === "string" && glyph.length === 1 && ")]}\u27E9\u230B\u2309".indexOf(glyph) >= 0;
        }
        var symmetricFences = /^(?:\|{1,3}|\u2016|\u2225)$/;

        function markGroupedLimitBoundaries(runs) {
            // Literal parentheses may share a token with a following Unicode index.
            // Resolve balanced groups before index validation, including groups split
            // across tokens. Independent token contents are never joined into a name.
            var stack = [];
            var groupIndex = 0;
            function operand(isLimit) {
                if (stack.length === 0) return;
                var frame = stack[stack.length - 1];
                frame.count++;
                frame.onlyLimit = frame.onlyLimit && isLimit;
            }
            function flushChunk() {
                if (!invisibleIndexText.test(chunk)) {
                    var value = indexBaseEdges(chunk);
                    operand(limitText(value) || (r.limitOrigin && value === whole));
                    seen = true;
                    r.groupLimitAtEnd = 0;
                }
                chunk = "";
            }
            for (var i = 0; i < runs.length; i++) {
                var r = runs[i];
                if (r.kind !== "text" || invisibleIndexText.test(r.text)) continue;
                if (r.level !== 0) { operand(false); continue; }
                var text = r.text, whole = indexBaseEdges(text), chunk = "", seen = false;
                r.groupLimitAtStart = r.groupLimitAtEnd = 0;
                for (var at = 0; at < text.length; at++) {
                    var ch = text.charAt(at), vertical = symmetricFences.test(ch);
                    var isOpen = has(openingFences, ch), isClose = isClosingFence(ch);
                    if (!vertical && !isOpen && !isClose) { chunk += ch; continue; }
                    flushChunk();
                    if (ch === "|") {
                        while (at + 1 < text.length && text.charAt(at + 1) === "|") { ch += "|"; at++; }
                    }
                    var top = stack.length ? stack[stack.length - 1] : null;
                    if (vertical) { isClose = top !== null && top.close === ch; isOpen = !isClose; }
                    if (isOpen) {
                        stack.push({close: vertical ? ch : openingFences[ch], count: 0, onlyLimit: true,
                            openingRun: r, startsRun: !seen});
                        r.groupLimitAtEnd = 0;
                    } else if (top !== null && top.close === ch) {
                        stack.pop();
                        var isBare = top.count === 1 && top.onlyLimit;
                        operand(isBare);
                        r.groupLimitAtEnd = isBare ? ++groupIndex : 0;
                        if (isBare && top.startsRun) top.openingRun.groupLimitAtStart = groupIndex;
                    } else {
                        // Unmatched delimiters do not prove an enclosing operator.
                        stack = [];
                        r.groupLimitAtEnd = 0;
                    }
                    seen = true;
                }
                flushChunk();
            }
        }
        function groupedLimitBase(f) {
            markGroupedLimitBoundaries(f.runs);
            var first = null, last = null;
            for (var i = 0; i < f.runs.length; i++) {
                var r = f.runs[i];
                if (r.kind !== "text" || invisibleIndexText.test(r.text)) continue;
                if (first === null) first = r;
                last = r;
            }
            return first !== null && first.groupLimitAtStart && first.groupLimitAtStart === last.groupLimitAtEnd;
        }
        // The 58 mathematical Greek positions share the same font mappings.
        var baseLetters = "\u0391\u0392\u0393\u0394\u0395\u0396\u0397\u0398\u0399\u039A\u039B\u039C\u039D\u039E\u039F\u03A0\u03A1\u03F4\u03A3\u03A4\u03A5\u03A6\u03A7\u03A8\u03A9\u2207" +
            "\u03B1\u03B2\u03B3\u03B4\u03B5\u03B6\u03B7\u03B8\u03B9\u03BA\u03BB\u03BC\u03BD\u03BE\u03BF\u03C0\u03C1\u03C2\u03C3\u03C4\u03C5\u03C6\u03C7\u03C8\u03C9\u2202\u03F5\u03D1\u03F0\u03D5\u03F1\u03D6";
        function orthographicCheckText(s) {
            // Unicode canonical Greek letter decompositions with a diaeresis or macron.
            // The matches are reduced to a single letter for classification only.
            // Mathematical Greek shares this spelling only when its ordinary letter would qualify.
            s = s.replace(/\uD835[\uDEA8-\uDFC9](?=[\u0304\u0308\u0344])/g, function (styled) {
                return baseLetters.charAt((styled.charCodeAt(1) - 0xDEA8) % 58);
            });
            return s.replace(/\u0435\u0308/g, "\u0451").replace(/\u0415\u0308/g, "\u0401")
                .replace(/\u0438\u0306/g, "\u0439").replace(/\u0418\u0306/g, "\u0419")
                .replace(/[\u03B9\u03C5](?:\u0308[\u0300\u0301\u0340-\u0342]|\u0344)|[\u0399\u03A5\u03B9\u03C5]\u0308|[\u0391\u0399\u03A5\u03B1\u03B9\u03C5]\u0304/g,
                    function (letter) { return letter.charAt(0); });
        }
        // A comparison such as 0<b/2 shares a prefix with markup. Require a
        // complete tag, including its closing angle and any quoted attributes.
        var protocolTag = /<(?:\/(?:b|i|up|down|enclose)[ \t\r\n]*>|(?:b|i|up|down|enclose)(?:[ \t\r\n]+[^\s<>=!?"'\/]+[ \t\r\n]*=[ \t\r\n]*(?:"[^"<]*"|'[^'<]*'))*[ \t\r\n]*\/?>)/i;
        function reservedLiteral(s, n, runs, first) {
            if (s.indexOf("<") < 0) return;
            var match = protocolTag.exec(s);
            if (!match) return;
            if (runs) {
                var offset = match.index;
                for (var i = first; i < runs.length; i++) {
                    if (offset < runs[i].text.length) { n = runs[i]; break; }
                    offset -= runs[i].text.length;
                }
            }
            refuse(n, "RESERVED_LITERAL", "Literal text collides with the output markup protocol");
        }
        function forbiddenGlyphs(s, n, isText) {
            if (/[\u221A\u221B\u221C\u23B7]/.test(s)) refuse(n, "FORBIDDEN_ROOT", "Root notation is forbidden");
            // These combining bars and mathematical arrows are decorations even in
            // mtext/ms. Ordinary orthographic accents in text remain literal text.
            if (/[\u0305\u0332\u0333\u033F\u034D\u034E\u0350\u0354-\u0356\u0362\u1AB3\u20D0\u20D1\u20D4-\u20D7\u20DB\u20DC\u20E1\u20E7-\u20EA\u20EC-\u20F0]/.test(s)) {
                refuse(n, "FORBIDDEN_ACCENT", "Combining mathematical accents are forbidden");
            }
            if (!isText && /[\u0302\u0303\u0304\u0305\u0307\u0308\u20D6\u20D7\u20E1]/.test(orthographicCheckText(s))) {
                refuse(n, "FORBIDDEN_ACCENT", "Combining mathematical accents are forbidden");
            }
        }
        function renderToken(n, c) {
            var s = tokenText(n);
            if (n.name !== "mtext" && c.preserve !== "preserve") {
                s = s.replace(/[ \t\r\n]+/g, " ").replace(/^ +| +$/g, "");
            } else if (c.preserve !== "preserve") {
                s = s.replace(/\r\n|\r|\n|\t/g, " ");
            }
            if (n.name === "ms") s = attr(n, "lquote", '"') + s + attr(n, "rquote", '"');
            reservedLiteral(s, n);
            forbiddenGlyphs(s, n, n.name === "mtext" || n.name === "ms");
            if (s === "") return empty();
            var italic = c.italic === null ? n.name === "mi" && codepointLength(s) === 1 : c.italic;
            if (italic && n.name !== "ms" && isUpright(s)) italic = false;
            var a = [], buffer = "", script = false;
            // This property is constant for the token; calculating it inside the
            // character loop made long mtext tokens quadratic in their length.
            var allowASCIIPrime = n.name !== "ms" && (n.name !== "mtext" || primeOnly(s.replace(/\s/g, "")));
            function flush() {
                if (buffer !== "") {
                    var valueRun = run(buffer, italic, 0, false, n, c.bold);
                    valueRun.limitOperator = limitText(buffer) || declaredLimit(n);
                    valueRun.limitOrigin = valueRun.limitOperator;
                    valueRun.attachable = terminalBase(indexBaseEdges(buffer));
                    if (n.name === "ms") valueRun.spacingLiteral = true;
                    else if (n.name === "mtext") describeMathTextPunctuation(valueRun);
                    else if (buffer.indexOf(";") >= 0) valueRun.mathSemicolon = true;
                    a.push(valueRun);
                    buffer = "";
                }
            }
            for (var i = 0; i < s.length; i++) {
                var ch = pointAt(s, i);
                if (ch.length === 2) i++;
                var indexLevel = intrinsicIndexLevel(ch);
                // Unicode prime glyphs are already raised in every token type.
                // An ASCII apostrophe in ordinary prose remains ordinary text.
                var pr = isPrime(ch) && (ch !== "'" || allowASCIIPrime);
                if (indexLevel !== 0 || pr) {
                    if (c.depth > 0) refuse(n, "NESTED_SCRIPT", "A Unicode index or prime appears inside another index (level 2 or higher)");
                    flush();
                    // Keep the source glyph through structural validation.
                    a.push(run(ch, false, indexLevel || 1, true, n, c.bold));
                    script = true;
                } else if (largeOperators.indexOf(ch) >= 0) {
                    flush();
                    var operatorRun = run(ch, italic, 0, false, n, c.bold);
                    operatorRun.limitOperator = true;
                    operatorRun.limitOrigin = true;
                    a.push(operatorRun);
                } else buffer += ch;
            }
            flush();
            // A prefix encoded inside the same token as its visible base belongs to
            // that base, rather than to an unrelated operator in the preceding token.
            var firstBase = -1, precedingBase = false;
            for (i = 0; i < a.length; i++) {
                if (a[i].level === 0 && !invisibleIndexText.test(a[i].text)) {
                    if (firstBase < 0) firstBase = i;
                    precedingBase = a[i].attachable && !a[i].limitOperator;
                } else if (a[i].intrinsic && precedingBase) a[i].precedingTokenBase = true;
            }
            if (firstBase > 0 && !a[firstBase].limitOperator && a[firstBase].attachable) {
                for (i = 0; i < firstBase; i++) a[i].followingTokenBase = true;
            }
            var k = whitespace(s) ? "space" : (n.name === "mo" && !primeOnly(s) ? "operator" : "atom");
            if (k === "atom" && !primeOnly(s) && !atomicToken(s)) {
                k = "sequence";
            }
            var f = fragment(a, k, script, s);
            describeMathToken(f, n, s);
            if (script && firstBase < 0) {
                // A ready-made index continues the preceding operand.
                f.mathOperand = false;
                f.uprightFactor = false;
                f.spacingPostfix = true;
            } else if (script && n.name === "mn") {
                var baseText = "";
                for (i = 0; i < a.length; i++) {
                    if (a[i].level === 0) baseText += a[i].text;
                }
                if (numberToken.test(trim(baseText))) f.mathOperand = true;
            }
            return markLimitEdges(f);
        }
        function literalFragment(s, n, c, origin) {
            var pseudo = { name: "mo", qname: "mo", ns: MATH_NS, attrs: {}, path: n.path,
                scriptOwner: n.path + origin,
                children: [{ name: "#text", text: s, path: n.path }] };
            return renderToken(pseudo, { depth: c.depth, italic: false, bold: c.bold, preserve: "preserve", token: null });
        }
        function semanticPresentation(n) {
            var a = children(n);
            if (a.length === 0) refuse(n, "EMPTY_SEMANTICS", "semantics has no presentation");
            for (var j = 1; j < a.length; j++) {
                checkNamespace(a[j]);
                if (a[j].name !== "annotation" && a[j].name !== "annotation-xml") {
                    refuse(a[j], "SEMANTICS_STRUCTURE", "Only annotations may follow the primary expression");
                }
            }
            checkNamespace(a[0]);
            if (a[0].name !== "annotation" && a[0].name !== "annotation-xml") return a[0];
            var presentation = null;
            for (var i = 0; i < a.length; i++) {
                var enc = key(attr(a[i], "encoding", ""));
                if (a[i].name === "annotation-xml" &&
                        (enc === "mathml-presentation" || enc === "application/mathml-presentation+xml")) {
                    var b = children(a[i]);
                    if (b.length !== 1 || presentation !== null) {
                        refuse(a[i], "SEMANTICS_STRUCTURE", "Exactly one unambiguous presentation annotation is required");
                    }
                    checkInlineVisibility(a[i]);
                    presentation = b[0];
                }
            }
            if (presentation !== null) return presentation;
            refuse(n, "NO_PRESENTATION", "No supported presentation branch");
        }
        function unwrapped(n) {
            var last;
            while (n && n !== last) {
                last = n;
                checkNamespace(n);
                if (n.name === "semantics") n = semanticPresentation(n);
                else if (n.name === "mrow" || n.name === "mstyle" || n.name === "mpadded") {
                    var a = children(n);
                    if (a.length === 1) n = a[0];
                }
            }
            return n;
        }
        function isLimitBase(n) {
            n = unwrapped(n);
            if (!n) return false;
            if (n.name === "mfenced" || n.name === "mrow" || n.name === "math" ||
                    n.name === "mstyle" || n.name === "mpadded") {
                var a = children(n), candidate = null;
                for (var j = 0; j < a.length; j++) {
                    var ch = unwrapped(a[j]);
                    if (spaceLikeNode(ch)) continue;
                    if (ch.name === "mo" && fenceText(tokenText(ch)) && !declaredLimit(ch)) continue;
                    if (candidate !== null) return false;
                    candidate = ch;
                }
                return candidate !== null && isLimitBase(candidate);
            }
            if (n.name === "mo" || n.name === "mi" || n.name === "mtext" || n.name === "mn") {
                var t = trim(tokenText(n));
                return declaredLimit(n) || limitText(t);
            }
            return false;
        }
        function spaceLikeNode(n) {
            n = unwrapped(n);
            if (n.name === "mspace") return true;
            if (n.name === "mi" || n.name === "mn" || n.name === "mo" || n.name === "mtext") {
                return invisibleIndexText.test(tokenText(n));
            }
            if (n.name === "mrow" || n.name === "mstyle" || n.name === "mpadded" || n.name === "math") {
                var a = children(n);
                for (var i = 0; i < a.length; i++) if (!spaceLikeNode(a[i])) return false;
                return true;
            }
            return false;
        }
        function primePayload(n, context) {
            var parts = [];
            function collect(p, parent) {
                checkNamespace(p);
                var c = style(p, parent);
                if (p.name === "mo" || p.name === "mi" || p.name === "mn" || p.name === "mtext") {
                    var s = tokenText(p);
                    if (p.name !== "mtext" && c.preserve !== "preserve") {
                        s = s.replace(/[ \t\r\n]+/g, " ").replace(/^ +| +$/g, "");
                    } else if (c.preserve !== "preserve") s = s.replace(/\r\n|\r|\n|\t/g, " ");
                    if (!/^[\s\u2032-\u2037\u2057']*$/.test(s)) return false;
                    if (s) parts.push({ text: s, bold: c.bold });
                    return true;
                }
                if (p.name === "mspace") {
                    var spacing = renderSpace(p);
                    for (var j = 0; j < spacing.runs.length; j++) {
                        parts.push({ text: spacing.runs[j].text, bold: false });
                    }
                    return true;
                }
                if (p.name === "semantics") return collect(semanticPresentation(p), c);
                if (p.name === "mrow" || p.name === "mstyle" || p.name === "mpadded") {
                    for (var i = 0; i < p.children.length; i++) {
                        var child = p.children[i];
                        if (child.name === "#text") {
                            if (!whitespace(child.text)) return false;
                            if (!xmlWhitespace(child.text)) parts.push({ text: child.text, bold: false });
                        } else if (!collect(child, c)) return false;
                    }
                    if (p.name === "mpadded") {
                        note("mpadded geometry was flattened; its complete visible content was retained.");
                    }
                    return true;
                }
                return false;
            }
            if (!collect(n, context)) return null;
            var text = [];
            for (var i = 0; i < parts.length; i++) text.push(parts[i].text);
            var value = text.join("");
            return primeOnly(value.replace(/\s/g, "")) ? { parts: parts, text: value } : null;
        }
        function shift(f, level, n) {
            for (var i = 0; i < f.runs.length; i++) {
                var r = f.runs[i];
                if (r.kind !== "text") continue;
                if (r.level !== 0 || r.intrinsic) refuse(n, "NESTED_SCRIPT", "An index contains another index (level 2 or higher)");
                r.level = level;
                r.owner = n.path;
                r.explicitIndex = true;
            }
            f.scripted = meaningful(f);
            return f;
        }
        function renderScriptPart(n, level, c) {
            var p = primePayload(n, c);
            if (p !== null) {
                if (level < 0) refuse(n, "MIXED_SCRIPTS", "A prime cannot be a lower index");
                var primeRuns = [];
                for (var i = 0; i < p.parts.length; i++) {
                    var part = p.parts[i];
                    var pieces = part.text.match(/\s+|[^\s]+/g);
                    for (var j = 0; pieces && j < pieces.length; j++) {
                        var isGap = whitespace(pieces[j]);
                        var primeRun = run(pieces[j], false, level, !isGap, n, !isGap && part.bold);
                        primeRun.explicitIndex = true;
                        primeRuns.push(primeRun);
                    }
                }
                return fragment(primeRuns, "atom", true, p.text);
            }
            // Only the index argument increases the index level. The base stays at its current level.
            return shift(render(n, shiftedContext(c)), level, n);
        }
        function needsScriptGrouping(base) {
            if (base.kind === "group") return false;
            if (base.scripted) return true;
            // Exporters may attach a script to the closing fence alone. It already
            // closes the source group and must not be surrounded by another pair.
            if (base.kind === "operator") {
                var value = indexBaseEdges(base.value);
                if (isClosingFence(value) || value === "\u232A" || symmetricFences.test(value)) return false;
            }
            return base.kind !== "atom";
        }
        function preserveIndexGaps(base, left, right) {
            // A space-only slot carries layout, but cannot make a limit or a second visible index.
            if (!left.length && !right.length) return base;
            base.runs = left.concat(base.runs, right);
            if (base.presentationParts) {
                var parts = [];
                if (left.length) parts.push(fragment(left, "space", false, ""));
                append(parts, base.presentationParts);
                if (right.length) parts.push(fragment(right, "space", false, ""));
                base.presentationParts = parts;
            }
            return base;
        }
        function renderScript(n, c) {
            var a = requireCount(n, n.name === "msubsup" ? 3 : 2);
            var lower = empty(), upper = empty();
            if (n.name === "msub" || n.name === "msubsup") lower = renderScriptPart(a[1], -1, c);
            if (n.name === "msup") upper = renderScriptPart(a[1], 1, c);
            else if (n.name === "msubsup") upper = renderScriptPart(a[2], 1, c);
            var hasLower = meaningful(lower), hasUpper = meaningful(upper);
            var hasScript = hasLower || hasUpper;
            if (hasLower && hasUpper) refuse(n, "MIXED_SCRIPTS", "Both lower and upper indices on one side");
            if (hasScript && c.depth > 0) refuse(n, "NESTED_SCRIPT", "An index has its own index (level 2 or higher)");
            var base = render(a[0], c);
            if (!meaningful(base) || (hasScript && !visibleIndexBase(base))) {
                refuse(a[0], "EMPTY_BASE", "An index requires a visible base");
            }
            if (!hasScript) return preserveIndexGaps(base, [], lower.runs.concat(upper.runs));
            if (base.limitBase || isLimitBase(a[0]) || groupedLimitBase(base)) {
                refuse(n, "OPERATOR_LIMIT", "Operator limits/captions are forbidden (D5)");
            }
            var indexedOperand = base.mathOperand || base.uprightFactor;
            if (needsScriptGrouping(base)) base = group(base, n);
            var out = [];
            append(out, base.runs);
            append(out, lower.runs);
            append(out, upper.runs);
            var scriptedBase = fragment(out, "atom", true, "");
            scriptedBase.mathOperand = indexedOperand;
            return scriptedBase;
        }
        function renderMulti(n, c) {
            var a = children(n);
            if (a.length < 1) refuse(n, "ARGUMENT_COUNT", "mmultiscripts requires a base");
            var post = [], pre = [], target = post, seenPre = false;
            for (var i = 1; i < a.length; i++) {
                checkNamespace(a[i]);
                if (a[i].name === "mprescripts") {
                    if (seenPre || children(a[i]).length || trim(tokenText(a[i])) !== "") {
                        refuse(a[i], "MULTISCRIPT_STRUCTURE", "Invalid or repeated mprescripts");
                    }
                    seenPre = true;
                    target = pre;
                } else target.push(a[i]);
            }
            function side(items) {
                if (items.length % 2 !== 0) refuse(n, "MULTISCRIPT_STRUCTURE", "Index positions must form pairs");
                function part(p, level) {
                    if (p.name === "none") {
                        if (children(p).length || trim(tokenText(p)) !== "") refuse(p, "MULTISCRIPT_STRUCTURE", "none must be empty");
                        return empty();
                    }
                    return renderScriptPart(p, level, c);
                }
                var runs = [];
                for (var j = 0; j < items.length; j += 2) {
                    var lower = part(items[j], -1), upper = part(items[j + 1], 1);
                    var hasLower = meaningful(lower), hasUpper = meaningful(upper);
                    if (hasLower && hasUpper) refuse(n, "MIXED_SCRIPTS", "Both lower and upper indices in one column");
                    append(runs, lower.runs);
                    append(runs, upper.runs);
                }
                return fragment(runs, "atom", runs.length > 0, "");
            }
            var left = side(pre), right = side(post);
            var hasScript = meaningful(left) || meaningful(right);
            if (hasScript && c.depth > 0) refuse(n, "NESTED_SCRIPT", "An index has its own index (level 2 or higher)");
            var base = render(a[0], c);
            if (!meaningful(base) || (hasScript && !visibleIndexBase(base))) {
                refuse(a[0], "EMPTY_BASE", "Multiscripts require a visible base");
            }
            if (!hasScript) return preserveIndexGaps(base, left.runs, right.runs);
            if (base.limitBase || isLimitBase(a[0]) || groupedLimitBase(base)) {
                refuse(n, "OPERATOR_LIMIT", "Operator limits/captions are forbidden (D5)");
            }
            var indexedOperand = base.mathOperand || base.uprightFactor;
            if (needsScriptGrouping(base)) base = group(base, n);
            var out = [];
            append(out, left.runs);
            append(out, base.runs);
            append(out, right.runs);
            var scriptedBase = fragment(out, "atom", true, "");
            scriptedBase.mathOperand = indexedOperand;
            return scriptedBase;
        }
        function zeroThickness(v) {
            v = trim(v);
            // MathML layout clamps a negative fraction bar thickness to zero.
            if (/^negative(?:veryverythin|verythin|thin|medium|thick|verythick|veryverythick)mathspace$/.test(v)) return true;
            var m = /^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?(?:em|rem|ex|rex|cap|rcap|ch|rch|ic|ric|lh|rlh|px|pt|pc|in|cm|mm|q|(?:s|l|d)?v(?:w|h|i|b|min|max)|cqw|cqh|cqi|cqb|cqmin|cqmax|%)?$/i.exec(v);
            return m !== null && (m[1] === "-" || !/[1-9]/.test(m[2]));
        }
        function renderFraction(n, c) {
            var a = requireCount(n, 2);
            if (zeroThickness(attr(n, "linethickness", "medium"))) {
                refuse(n, "ZERO_LINE_FRACTION", "A fraction without a line may be binomial/stack notation (D8)");
            }
            // MathML defaults to a horizontal bar. Only an explicit effective
            // bevelled=true establishes that the fraction has a diagonal stroke.
            if (attr(n, "bevelled", "false").replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "") !== "true") {
                refuse(n, "HORIZONTAL_FRACTION", "A horizontal fraction must remain a MathType object");
            }
            var num = render(a[0], c), den = render(a[1], c);
            if (!meaningful(num) || !meaningful(den)) refuse(n, "EMPTY_FRACTION", "Both fraction arguments must be nonempty");
            if (num.kind !== "atom" && num.kind !== "group") num = group(num, n);
            if (den.kind !== "atom" && den.kind !== "group") den = group(den, n);
            var out = [];
            append(out, num.runs);
            out.push(run("/", false, 0, false, n));
            append(out, den.runs);
            var fraction = fragment(out, "fraction", num.scripted || den.scripted, "");
            fraction.mathOperand = true;
            return fraction;
        }
        function splitPoints(s) {
            var a = [];
            for (var i = 0; i < s.length; i++) {
                var ch = s.charAt(i), cp = s.charCodeAt(i);
                if (cp >= 0xD800 && cp <= 0xDBFF && i + 1 < s.length) ch += s.charAt(++i);
                a.push(ch);
            }
            return a;
        }
        function renderFenced(n, c) {
            var a = children(n), open = attr(n, "open", "("), close = attr(n, "close", ")");
            // Fence attributes are mo contents and follow XML whitespace collapsing.
            open = open.replace(/[ \t\r\n]+/g, " ").replace(/^ +| +$/g, "");
            close = close.replace(/[ \t\r\n]+/g, " ").replace(/^ +| +$/g, "");
            var sep = splitPoints(attr(n, "separators", ",").replace(/[ \t\r\n]/g, ""));
            // Validate each fence and only the separators that are actually rendered.
            // Concatenating open+close would fabricate text absent from nonempty fences.
            var parts = [literalFragment(open, n, c, "/@open")];
            function separatorAt(i) {
                if (i <= 0 || i >= a.length) return null;
                return sep.length ? sep[Math.min(i - 1, sep.length - 1)] : "";
            }
            function bindsArgument(s) { return s !== null && !/^[,;:]$/.test(s); }
            var previousArgument = null;
            for (var i = 0; i < a.length; i++) {
                var before = separatorAt(i);
                var f = render(a[i], c);
                if (before) {
                    var separator = literalFragment(before, n, c, "/@separators[" + i + "]");
                    // mfenced explicitly separates its children, including string arguments.
                    if (separator.spacingComma && meaningful(previousArgument) && meaningful(f)) {
                        separator.spacingComma.run.mathComma = separator.spacingComma.offset;
                    }
                    parts.push(separator);
                }
                previousArgument = f;
                if ((f.kind === "fraction" || f.kind === "sequence") &&
                        (bindsArgument(before) || bindsArgument(separatorAt(i + 1)))) {
                    f = group(f, n);
                }
                parts.push(f);
            }
            parts.push(literalFragment(close, n, c, "/@close"));
            var combined = combineSequence(parts, n);
            if (combined.kind === "sequence" && (open === "" || close === "")) {
                // At an unfenced edge an outside factorial, divisor or factor
                // is adjacent to the edge argument. Expose the displayed sequence
                // to its parent; explicitly grouped arguments stay single fragments.
                var displayed = [];
                for (var j = 0; j < parts.length; j++) {
                    if (parts[j].presentationParts) append(displayed, parts[j].presentationParts);
                    else displayed.push(parts[j]);
                }
                var first = 0, last = displayed.length - 1;
                while (first <= last && displayed[first].kind === "space") first++;
                while (last >= first && displayed[last].kind === "space") last--;
                if (first <= last && ((open === "" && displayed[first].kind === "fraction") ||
                        (close === "" && displayed[last].kind === "fraction"))) {
                    combined.presentationParts = displayed;
                }
            }
            return combined;
        }
        function renderSpace(n) {
            if (children(n).length || trim(tokenText(n)) !== "") refuse(n, "SPACE_CONTENT", "mspace must be empty");
            var width = trim(attr(n, "width", "0"));
            var named = {
                "$veryverythinmathspace": 1 / 18, "$verythinmathspace": 2 / 18, "$thinmathspace": 3 / 18,
                "$mediummathspace": 4 / 18, "$thickmathspace": 5 / 18, "$verythickmathspace": 6 / 18,
                "$veryverythickmathspace": 7 / 18
            };
            var em = null, m, out = "";
            if (has(named, "$" + width)) em = named["$" + width];
            else if (/^negative/.test(width) && has(named, "$" + width.substring(8))) em = -named["$" + width.substring(8)];
            else {
                m = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)(em|ex|px|pt|pc|in|cm|mm|%)?$/.exec(width);
                if (m) {
                    var num = Number(m[1]), unit = m[2] || "em";
                    var factors = { "$em": 1, "$ex": 0.5, "$px": 1 / 16, "$pt": 1 / 12,
                        "$pc": 1, "$in": 6, "$cm": 6 / 2.54, "$mm": 6 / 25.4, "$%": 0.01 };
                    em = num * factors["$" + unit];
                    if (unit !== "em" && unit !== "%") note("Absolute/ex spacing is approximated in plain text; source font geometry is not retained.");
                }
            }
            if (em !== null && em < 0) {
                note("Negative mspace was flattened without text overlap: " + width);
            } else if (em === null || !isFinite(em)) {
                out = " ";
                note("An unknown/oversized mspace width was normalized to an ordinary space: " + width);
            } else if (em > 0) {
                if (em > 64) {
                    out = "\u2003";
                    note("A very large mspace was normalized to one em space: " + width);
                } else {
                    var whole = Math.floor(em), rem = em - whole;
                    for (var i = 0; i < whole; i++) out += "\u2003";
                    if (rem > 0.7) out += "\u2003";
                    else if (rem > 0.35) out += "\u2002";
                    else if (rem > 0.09) out += "\u2009";
                    else if (rem > 0) out += "\u200A";
                }
            }
            if (attr(n, "linebreak", "") === "newline") {
                if (out === "") out = " ";
                note("A requested mspace line break was flattened to a separator.");
            }
            return plain(out, n);
        }
        function sequenceKind(nonempty) {
            if (nonempty.length === 0) return "space";
            if (nonempty.length === 1) return nonempty[0].kind;
            var last = nonempty.length - 1;
            if (nonempty[0].kind !== "operator" || nonempty[last].kind !== "operator") return "sequence";
            var outer = nonempty[0].value;
            var expected = has(openingFences, outer) ? openingFences[outer] :
                (symmetricFences.test(outer) ? outer : "");
            if (expected !== nonempty[last].value) return "sequence";
            if (!expected) return "sequence";
            var stack = [expected];
            // Only a fence that encloses the whole displayed expression can stand
            // in for parentheses around a numerator, denominator or script base.
            // A token may contain several delimiters, and indices have their own level.
            var fences = /[()\[\]{}\u27E8\u27E9\u230A\u230B\u2308\u2309\u2016\u2225]|\|+/g;
            for (var i = 1; i < last; i++) {
                var runs = nonempty[i].runs;
                for (var j = 0; j < runs.length; j++) {
                    var r = runs[j];
                    if (r.kind !== "text" || r.level !== 0 || r.spacingLiteral) continue;
                    fences.lastIndex = 0;
                    var match;
                    while ((match = fences.exec(r.text)) !== null) {
                        var glyph = match[0];
                        if (glyph === stack[stack.length - 1]) {
                            stack.pop();
                            if (stack.length === 0) return "sequence";
                        } else if (has(openingFences, glyph)) {
                            stack.push(openingFences[glyph]);
                        } else if (isClosingFence(glyph)) {
                            return "sequence";
                        }
                    }
                }
            }
            return stack.length === 1 ? "group" : "sequence";
        }
        var multiplicative = /^(?:[\/\u00F7\u2044\u2215*\u00D7\u00B7\u2217\u2219\u22C5\u2297\u2061\u2062]+)$/;
        var postfix = /^[!%\u2030\u2031\u00B0]+$/;
        function adjacentFraction(part, after) {
            return part && (part.scripted || part.kind !== "operator" || multiplicative.test(part.value) ||
                (after ? postfix.test(part.value) || has(openingFences, part.value) || part.value === "\u2329" :
                    part.functionHead || isClosingFence(part.value) || part.value === "\u232A"));
        }
        var contextualRelations = "<>\u2264\u2265\u2192\u21A6\u21D2\u2208\u2209\u2286\u2287\u22A5";
        var spacedOperators = "+-\u2212\u2013\u00D7\u00B7\u22C5\u2219\u2217*\u2229\u222A" + contextualRelations;
        var mandatoryRelations = "=\u2260\u2248";
        var inputOperators = spacedOperators + mandatoryRelations + "\u00B1\u2213/\u00F7\u2044\u2215,;:\u2061\u2062\u2063\u2064";
        var mathSigns = "+-\u2212\u2013";
        var functionHeads = /^(?:sin|cos|tan|tg|cot|ctg|sec|csc|cosec|sinh|cosh|tanh|coth|sh|ch|th|cth|arcsin|arccos|arctan|arctg|arccot|arcctg|ln|lg|log|exp|det)$/i;
        var numberToken = /^[+\-\u2212\u2013]?(?:[0-9]+(?:[.,][0-9]+)?|[.,][0-9]+)(?:[eE][+\-\u2212\u2013]?[0-9]+)?$/;
        function isInputOperator(glyph) {
            return typeof glyph === "string" && glyph.length === 1 && inputOperators.indexOf(glyph) >= 0;
        }

        function isSimpleMathValue(text) {
            var value = trim(text);
            return numberToken.test(value) || /^[A-Za-z\u0370-\u03FF\u0400-\u045F]$/.test(value);
        }

        function describeMathTextPunctuation(r) {
            var text = r.text;
            if (trim(text) === ";") {
                r.mathSemicolon = true;
            } else if (text.indexOf(";") >= 0) {
                // An mtext token can hold a simple list or descriptive prose.
                var values = text.split(";");
                for (var i = 0; i < values.length; i++) {
                    if (!isSimpleMathValue(values[i])) return;
                }
                r.mathSemicolon = true;
            } else {
                var relation = /[<>\u2264\u2265\u2192\u21A6\u21D2\u2208\u2209\u2286\u2287\u22A5]/.exec(text);
                if (relation && isSimpleMathValue(text.substring(0, relation.index)) &&
                        isSimpleMathValue(text.substring(relation.index + 1))) {
                    r.mathRelation = relation.index;
                }
            }
        }

        function describeMathToken(f, n, s) {
            var value = trim(s);
            var numeric = n.name === "mn" ? value.replace(/[,;]$/, "") : "";
            var singleRun = f.runs.length === 1 ? f.runs[0] : null;
            var form = key(attr(n, "form", ""));
            var relation = value.length === 1 && contextualRelations.indexOf(value) >= 0;
            if ((n.name === "mtext" && value === ";") ||
                    (value.length === 1 && mandatoryRelations.indexOf(value) >= 0)) f.spacingSymbol = value;
            if (n.name === "mo") {
                f.spacingSymbol = value;
                f.spacingPostfix = postfix.test(value) || primeOnly(value);
                f.factorialPostfix = !n.scriptOwner && /^!+$/.test(value) && (form === "" || form === "postfix");
                f.invisibleOperator = /^[\u2061-\u2064]+$/.test(value);
                if (singleRun && value === "\u2061") f.applyFunctionRun = singleRun;
                if (singleRun && value === ",") {
                    f.spacingComma = { run: singleRun, offset: s.indexOf(","), side: "middle",
                        explicit: key(attr(n, "separator", "")) === "true" ||
                            (n.scriptOwner && n.scriptOwner.indexOf("/@separators[") >= 0) };
                }
            }
            var textToken = n.name === "mi" || n.name === "mtext";
            if ((n.name === "mo" || textToken) && !n.scriptOwner && singleRun && value.length === 1 &&
                    spacedOperators.indexOf(value) >= 0 && !declaredLimit(n) &&
                    key(attr(n, "fence", "")) !== "true" && key(attr(n, "separator", "")) !== "true" &&
                    /^(?:prefix|infix|postfix)?$/.test(form)) {
                if (n.name === "mo" || relation) {
                    f.spacingSymbol = value;
                    f.spacingOp = { run: singleRun, form: form, sign: mathSigns.indexOf(value) >= 0,
                        hyphen: value === "-", relation: relation };
                } else if (form === "infix" || (form === "" && /^[+\u2212\u00D7\u22C5\u2219\u2217*\u2229\u222A]$/.test(value))) {
                    // A standalone text or identifier sign needs two verified operands.
                    // Hyphens, en dashes, and middle dots also occur inside ordinary words or labels.
                    f.untypedInfix = { run: singleRun, glyph: value, explicit: form === "infix" };
                }
            }
            if (singleRun && !n.scriptOwner && functionHeads.test(value)) {
                if (n.name === "mi" || n.name === "mo") f.functionRun = singleRun;
                else if (n.name === "mtext") f.textFunctionRun = singleRun;
            }
            if (f.functionRun || (n.name === "mo" && !n.scriptOwner && value.length === 1 &&
                        (largeOperators.indexOf(value) >= 0 ||
                            ("\u2229\u222A".indexOf(value) >= 0 && f.spacingOp &&
                                form !== "infix" && form !== "postfix")))) {
                f.functionHead = true;
            } else if (!n.scriptOwner && /^(?:mo|mi|mn)$/.test(n.name) && /^[\u2205\u221E]$/.test(value)) {
                f.mathOperand = true;
            } else if (n.name === "mn" && numberToken.test(numeric)) {
                f.mathOperand = true;
                f.numericSpacingOperand = true;
                // MathType may put a following list/condition separator inside mn (52,).
                f.trailingSeparator = numeric.length !== value.length;
                if (singleRun && value.charAt(0) === "-") singleRun.mathHyphen = true;
                if (singleRun && f.trailingSeparator && value.charAt(value.length - 1) === ",") {
                    f.spacingComma = { run: singleRun, offset: s.lastIndexOf(","), side: "after" };
                } else if (singleRun && value.charAt(0) === ",") {
                    // A leading comma can also be a decimal point. Require a separate left operand later.
                    f.spacingComma = { run: singleRun, offset: s.indexOf(","), side: "before" };
                }
            } else if (n.name === "mi" && !isInputOperator(value) && !primeOnly(value) && !fenceText(value) && !postfix.test(value) &&
                    atomicToken(value) && terminalBase(value)) {
                f.mathOperand = true;
            }
            if ((n.name === "mi" || n.name === "mn") && primeOnly(value)) f.spacingPostfix = true;
            if (!n.scriptOwner && s === value && f.runs.length === 1 &&
                    /^[A-Za-z\u0391-\u03A1\u03A3-\u03A9\u03B1-\u03C9\u0401\u0410-\u044F\u0451]$/.test(value)) {
                // MathType can export a single upright variable as text or as an untyped mo.
                f.uprightFactor = n.name === "mtext" || (n.name === "mo" && !declaredLimit(n) &&
                    key(attr(n, "form", "")) === "" && key(attr(n, "fence", "")) !== "true" &&
                    key(attr(n, "separator", "")) !== "true");
            }
        }

        function spacingFences(items, operands) {
            var stack = [], pairs = [];
            var mayOpenBar = true, mayClose = false;
            for (var i = 0; i < items.length; i++) {
                var f = items[i], glyph = f.spacingSymbol;
                var previousCanClose = mayClose;
                pairs[i] = -1;
                mayClose = (operands[i] && !f.trailingSeparator) || (f.spacingPostfix && previousCanClose);
                if (has(openingFences, glyph) || glyph === "\u2329" ||
                        (mayOpenBar && symmetricFences.test(glyph) &&
                            (!stack.length || stack[stack.length - 1].close !== glyph))) {
                    var close = glyph;
                    if (has(openingFences, glyph)) close = openingFences[glyph];
                    else if (glyph === "\u2329") close = "\u232A";
                    stack.push({ index: i, close: close });
                    mayOpenBar = true;
                } else if (isClosingFence(glyph) || glyph === "\u232A" || symmetricFences.test(glyph)) {
                    var top = stack.length ? stack[stack.length - 1] : null;
                    if (top && top.close === glyph && (previousCanClose || !symmetricFences.test(glyph))) {
                        stack.pop();
                        if (previousCanClose) {
                            pairs[top.index] = i;
                            pairs[i] = top.index;
                        }
                        mayClose = previousCanClose;
                    } else if (isClosingFence(glyph) || glyph === "\u232A") {
                        stack.length = 0;
                    }
                    mayOpenBar = false;
                } else {
                    mayOpenBar = isInputOperator(glyph) || f.functionHead;
                }
            }
            return pairs;
        }

        function touches(left, right) {
            var end = "", start = "", i;
            for (i = left.runs.length - 1; i >= 0 && end === ""; i--) end = left.runs[i].text;
            for (i = 0; i < right.runs.length && start === ""; i++) start = right.runs[i].text;
            return !whitespace(end.charAt(end.length - 1)) && !whitespace(start.charAt(0));
        }

        function needsInfixNeighbor(item) {
            var op = item.spacingOp;
            return op && (op.form === "infix" || (op.relation && op.form === ""));
        }

        function explicitSpacingFunction(part, next) {
            return next && next.applyFunctionRun && part.textFunctionRun;
        }

        // Assigned mathematical Latin and Greek letters in U+1D400..U+1D7CB.
        // The gaps exclude reserved slots, nabla and the partial differential.
        var mathematicalLetter = /^\uD835[\uDC00-\uDC54\uDC56-\uDC9C\uDC9E-\uDC9F\uDCA2\uDCA5-\uDCA6\uDCA9-\uDCAC\uDCAE-\uDCB9\uDCBB\uDCBD-\uDCC3\uDCC5-\uDD05\uDD07-\uDD0A\uDD0D-\uDD14\uDD16-\uDD1C\uDD1E-\uDD39\uDD3B-\uDD3E\uDD40-\uDD44\uDD46\uDD4A-\uDD50\uDD52-\uDEA5\uDEA8-\uDEC0\uDEC2-\uDEDA\uDEDC-\uDEFA\uDEFC-\uDF14\uDF16-\uDF34\uDF36-\uDF4E\uDF50-\uDF6E\uDF70-\uDF88\uDF8A-\uDFA8\uDFAA-\uDFC2\uDFC4-\uDFCB]$/;
        function knownSpacingOperand(part, fencePair) {
            return part && (fencePair >= 0 || (part.mathOperand &&
                (part.kind === "group" || part.kind === "fraction" || part.scripted ||
                    part.numericSpacingOperand || isSimpleMathValue(part.value) || mathematicalLetter.test(part.value))));
        }

        function classifySpacing(parts, result, n) {
            var items = [], gaps = [], hasGap = false;
            for (var i = 0; i < parts.length; i++) {
                var item = parts[i];
                if (item.kind === "space" && !item.invisibleOperator) {
                    for (var j = 0; j < item.runs.length && !hasGap; j++) {
                        hasGap = item.runs[j].text !== "";
                    }
                } else {
                    items.push(item);
                    gaps.push(hasGap);
                    hasGap = false;
                }
            }
            if (!items.length) return;
            if (items.length === 1) {
                var one = items[0];
                result.mathOperand = one.mathOperand;
                if (n.name !== "mfenced") {
                    result.numericSpacingOperand = one.numericSpacingOperand;
                    result.trailingSeparator = one.trailingSeparator;
                    result.spacingComma = one.spacingComma;
                    result.functionRun = one.functionRun;
                    result.applyFunctionRun = one.applyFunctionRun;
                    result.spacingSymbol = one.spacingSymbol;
                    result.spacingOp = one.spacingOp;
                    result.untypedInfix = one.untypedInfix;
                    result.textFunctionRun = one.textFunctionRun;
                    result.spacingPostfix = one.spacingPostfix;
                    result.factorialPostfix = one.factorialPostfix;
                    result.functionHead = one.functionHead;
                    result.invisibleOperator = one.invisibleOperator;
                    result.uprightFactor = one.uprightFactor;
                }
                return;
            }

            var operands = [];
            for (i = 0; i < items.length; i++) operands[i] = !!items[i].mathOperand;
            for (i = 1; i + 1 < items.length; i++) {
                if (!needsInfixNeighbor(items[i])) continue;
                // For an explicit infix or clear relation, a single upright
                // letter can be a variable if the opposite operand is known.
                if (items[i - 1].mathOperand && items[i + 1].uprightFactor) operands[i + 1] = true;
                if (items[i + 1].mathOperand && items[i - 1].uprightFactor) operands[i - 1] = true;
            }
            for (i = 1; i < items.length; i++) {
                var first = items[i - 1], second = items[i];
                if (gaps[i] || (!first.uprightFactor && !second.uprightFactor) || !touches(first, second)) continue;
                // The adjoining operand establishes an implicit product, not a standalone text label.
                if (first.uprightFactor && second.mathOperand) operands[i - 1] = true;
                if (first.mathOperand && second.uprightFactor) operands[i] = true;
            }
            var pairs = spacingFences(items, operands);
            var ambiguous = [];
            for (i = 1; i < items.length; i++) {
                var previous = items[i - 1], current = items[i], sign = previous.spacingSymbol;
                if ((sign === "+" || sign === "-") && sign === current.spacingSymbol &&
                        previous.spacingOp && previous.spacingOp.form === "" &&
                        current.spacingOp && current.spacingOp.form === "") {
                    // Bare ++ and -- can also be a single notation rather than two operators.
                    ambiguous[i - 1] = ambiguous[i] = true;
                }
            }
            var startsOperand = [], canEnd = false, expectsOperand = true, lastListBoundary = -1;
            var functionArgsClose = -1;
            for (i = items.length - 1; i >= 0; i--) {
                var part = items[i], op = part.spacingOp;
                var next = items[i + 1];
                var grouped = pairs[i] > i && startsOperand[i + 1];
                startsOperand[i] = !!(operands[i] || grouped ||
                    (op && !ambiguous[i] && op.sign && op.form !== "infix" && op.form !== "postfix" && startsOperand[i + 1]) ||
                    (part.functionHead && (startsOperand[i + 1] ||
                        (next && next.spacingSymbol === "\u2061" && startsOperand[i + 2]))) ||
                    (explicitSpacingFunction(part, next) && startsOperand[i + 2]));
            }
            for (i = 0; i < items.length; i++) {
                part = items[i];
                op = part.spacingOp;
                if (op) {
                    var left = canEnd || (op.form === "infix" && i > 0 && items[i - 1].functionHead);
                    var right = startsOperand[i + 1];
                    var binary = !ambiguous[i] && left && right && op.form !== "prefix" && op.form !== "postfix";
                    var unary = !ambiguous[i] && right && (op.form === "prefix" || (op.form === "" && expectsOperand));
                    op.run.mathSpacing = binary;
                    op.run.mathHyphen = op.hyphen && (binary || unary);
                }
                var untyped = part.untypedInfix;
                if (untyped) {
                    var rightItem = items[i + 1];
                    var leftAt = i - 1;
                    while (leftAt > 0 && items[leftAt].factorialPostfix) leftAt--;
                    var knownPair = knownSpacingOperand(items[leftAt], pairs[leftAt]) &&
                        (knownSpacingOperand(rightItem, pairs[i + 1]) ||
                            (rightItem && (rightItem.functionHead || explicitSpacingFunction(rightItem, items[i + 2]))));
                    var provenInfix = canEnd && startsOperand[i + 1] && (untyped.explicit || knownPair);
                    untyped.run.mathSpacing = provenInfix;
                    untyped.run.mathHyphen = provenInfix && untyped.glyph === "-";
                }
                var application = items[i + 1];
                var functionRun = part.functionRun || explicitSpacingFunction(part, application);
                if (functionRun) {
                    var argumentAt = i + 1, gapAfter = functionRun;
                    if (application && application.applyFunctionRun) {
                        gapAfter = application.applyFunctionRun;
                        argumentAt++;
                    }
                    var argument = items[argumentAt];
                    // ApplyFunction makes a following signed number an unambiguous argument.
                    var signedArgument = application && application.applyFunctionRun && argument &&
                        ((argument.numericSpacingOperand && mathSigns.indexOf(argument.value.charAt(0)) >= 0) ||
                        (argument.spacingOp && argument.spacingOp.sign &&
                            (argument.spacingOp.form === "" || argument.spacingOp.form === "prefix") &&
                            items[argumentAt + 1] && items[argumentAt + 1].numericSpacingOperand));
                    if (argument && ((argument.kind === "atom" && argument.mathOperand) || signedArgument)) {
                        // Keep ApplyFunction and put the gap after it, before the bare argument.
                        gapAfter.mathFunctionArgument = true;
                    } else if (pairs[argumentAt] > argumentAt && pairs[argumentAt] > functionArgsClose) {
                        functionArgsClose = pairs[argumentAt];
                    }
                }
                var comma = part.spacingComma;
                if (comma) {
                    var beforeComma = comma.side === "after" ? part : items[i - 1];
                    var afterComma = comma.side === "before" ? part : items[i + 1];
                    var leftOperand = comma.side === "after" ? operands[i] : canEnd;
                    var rightOperand = comma.side === "before" ? operands[i] : startsOperand[i + 1];
                    // Outside an explicit argument list, do not turn a bare ,50 into a separator.
                    var listContext = comma.side !== "before" || i < functionArgsClose ||
                        (lastListBoundary >= 0 && lastListBoundary === i - 2);
                    if (listContext && leftOperand && rightOperand && beforeComma && afterComma &&
                            (comma.explicit || !beforeComma.numericSpacingOperand || !afterComma.numericSpacingOperand)) {
                        comma.run.mathComma = comma.offset;
                    }
                }
                if (part.spacingSymbol === "," || part.spacingSymbol === ";" || part.trailingSeparator) lastListBoundary = i;
                if (operands[i]) {
                    canEnd = !part.trailingSeparator;
                    expectsOperand = !!part.trailingSeparator;
                } else if (pairs[i] >= 0 && pairs[i] < i) {
                    canEnd = canEnd && startsOperand[pairs[i]];
                    expectsOperand = false;
                } else if (part.spacingPostfix) {
                    expectsOperand = false;
                } else {
                    canEnd = false;
                    expectsOperand = pairs[i] > i || has(openingFences, part.spacingSymbol) ||
                        part.spacingSymbol === "\u2329" || isInputOperator(part.spacingSymbol) || part.functionHead;
                }
            }
            result.mathOperand = startsOperand[0] && canEnd;
        }

        function copyRunText(r, text) {
            var segment = run(text, r.italic, r.level, r.intrinsic, r, r.bold);
            segment.owner = r.owner;
            segment.explicitIndex = r.explicitIndex;
            return segment;
        }

        function normalizeIntrinsicScripts(runs) {
            function applyIndexSpacing(indexParts) {
                if (indexParts.length < 2) return;
                classifySpacing(indexParts, {}, { name: "mrow" });
            }
            var previous = null, indexParts = [];
            for (var i = 0; i < runs.length; i++) {
                var r = runs[i];
                var text = "";
                if (r.intrinsic) {
                    text = r.level < 0 ? subChars[r.text] : superChars[r.text];
                    // A prime explicitly inside an upper index gets the native position
                    // without changing the prime character into an apostrophe.
                    if (r.explicitIndex) r.intrinsic = false;
                }
                // Split exactly where a suffix and a prefix identify different source bases.
                var differentBases = previous && previous.precedingTokenBase && r.followingTokenBase && previous.owner !== r.owner;
                if (!text || differentBases || (previous && previous.level !== r.level)) {
                    applyIndexSpacing(indexParts);
                    indexParts = [];
                    previous = null;
                }
                if (!text) continue;
                r.text = text;
                r.intrinsic = false;
                if (previous) {
                    r.owner = previous.owner;
                    if (previous.precedingTokenBase) r.precedingTokenBase = true;
                }
                previous = r;
                // Analyze signs confined to the same sequence of precomposed indices.
                var name = "mi";
                if (/^[0-9]$/.test(text)) name = "mn";
                else if (isInputOperator(text) || fenceText(text)) name = "mo";
                var part = fragment([r], name === "mo" ? "operator" : "atom", false, text);
                describeMathToken(part, { name: name }, text);
                indexParts.push(part);
            }
            applyIndexSpacing(indexParts);
            return runs;
        }

        function splitSpacingRuns(runs) {
            var parts = [];
            // Keep ASCII multi-character operators such as := and >= together.
            var marks = /(?:[<>=!:]=+>?|=+>?|[<>\u2264\u2265\u2192\u21A6\u21D2\u2208\u2209\u2286\u2287\u22A5\u2260\u2248;,])/g;
            for (var i = 0; i < runs.length; i++) {
                var r = runs[i];
                if (r.mathHyphen) r.text = r.text.replace(/^(\s*)-/, "$1\u2013");
                if (!r.mathSemicolon && typeof r.mathComma !== "number" &&
                        typeof r.mathRelation !== "number" && !/[=\u2260\u2248]/.test(r.text)) {
                    parts.push(r);
                    continue;
                }
                marks.lastIndex = 0;
                var cursor = 0, match;
                while ((match = marks.exec(r.text)) !== null) {
                    var glyph = match[0];
                    var relation = glyph !== ";" && glyph !== ",";
                    if (relation) {
                        if (r.spacingLiteral && glyph === "\u2248") continue;
                        if (!/[=\u2260\u2248]/.test(glyph) && r.mathRelation !== match.index) continue;
                    } else if (glyph === ";" ? !r.mathSemicolon : r.mathComma !== match.index) continue;
                    if (match.index > cursor) parts.push(copyRunText(r, r.text.substring(cursor, match.index)));
                    var operator = copyRunText(r, glyph);
                    operator.mathSpacing = relation;
                    operator.mathPunctuation = !relation;
                    parts.push(operator);
                    cursor = marks.lastIndex;
                }
                if (cursor === 0) parts.push(r);
                else if (cursor < r.text.length) parts.push(copyRunText(r, r.text.substring(cursor)));
            }
            return parts;
        }

        function addOperatorSpaces(runs) {
            runs = splitSpacingRuns(runs);
            var out = [], before = null, after = [];
            var zeroWidth = /^[\u200B\u2060-\u2064]*$/;
            var leadingGap = /^[\u200B\u2060-\u2064]*\s/;
            var trailingGap = /\s[\u200B\u2060-\u2064]*$/;
            function gap(operator) {
                var space = run(" ", false, operator.level, false, operator);
                space.owner = operator.owner;
                space.explicitIndex = operator.explicitIndex;
                out.push(space);
                return space;
            }
            function punctuates(operator, next) {
                if (!next || (operator.level !== 0 && (next.level !== operator.level || next.owner !== operator.owner))) return false;
                var glyph = next.text.replace(/^[\u200B\u2060-\u2064]+/, "").charAt(0);
                return glyph !== "" && !isClosingFence(glyph) && glyph !== "\u232A" && ",;:".indexOf(glyph) < 0;
            }
            for (var i = runs.length - 1; i >= 0; i--) {
                var r = runs[i];
                after[i] = before;
                if (!zeroWidth.test(r.text)) before = r;
            }
            before = null;
            for (i = 0; i < runs.length; i++) {
                r = runs[i];
                if (r.mathSpacing && !leadingGap.test(r.text) && (!before || !trailingGap.test(before.text))) {
                    gap(r);
                }
                out.push(r);
                var invisible = zeroWidth.test(r.text);
                var functionGap = r.mathFunctionArgument && (!invisible || !before || !trailingGap.test(before.text));
                if (!invisible) before = r;
                if ((r.mathSpacing || functionGap || (r.mathPunctuation && punctuates(r, after[i]))) &&
                        !trailingGap.test(r.text) && (!after[i] || !leadingGap.test(after[i].text))) {
                    before = gap(r);
                }
            }
            return out;
        }

        function combineSequence(parts, n) {
            var nonempty = [], out = [], cursor = 0, scripted = false;
            for (var i = 0; i < parts.length; i++) if (parts[i].kind !== "space") nonempty.push(parts[i]);
            for (i = 0; i < parts.length; i++) {
                var f = parts[i];
                scripted = scripted || f.scripted;
                if (f.kind !== "space") {
                    var before = cursor > 0 ? nonempty[cursor - 1] : null;
                    var after = cursor + 1 < nonempty.length ? nonempty[cursor + 1] : null;
                    cursor++;
                    // Parenthesize the fraction itself where linear slash notation would
                    // otherwise let a neighboring factor or postfix operator change its scope.
                    if (f.kind === "fraction" && (adjacentFraction(before, false) || adjacentFraction(after, true))) {
                        f = group(f, n);
                    }
                }
                append(out, f.runs);
            }
            var value = nonempty.length === 1 ? nonempty[0].value : "";
            var combined = fragment(out, sequenceKind(nonempty), scripted, value);
            classifySpacing(parts, combined, n);
            return markLimitEdges(combined);
        }
        function renderSequence(n, c) {
            var parts = [];
            for (var i = 0; i < n.children.length; i++) {
                var ch = n.children[i];
                if (ch.name === "#text") {
                    if (!whitespace(ch.text)) refuse(ch, "CONTAINER_TEXT", "Text must be inside a token element");
                    if (!xmlWhitespace(ch.text)) parts.push(plain(ch.text, ch));
                } else {
                    var part = render(ch, c);
                    if (part.presentationParts) append(parts, part.presentationParts);
                    else parts.push(part);
                }
            }
            var combined = combineSequence(parts, n);
            // Keep the fragment for structural arguments. In a surrounding sequence,
            // a presentation wrapper contributes only its visible parts.
            if (n.name !== "math") combined.presentationParts = parts;
            return combined;
        }
        function render(n, parent) {
            checkNamespace(n);
            var c = style(n, parent);
            switch (n.name) {
                case "math":
                case "mrow":
                case "mstyle":
                    return renderSequence(n, c);
                case "mpadded":
                    note("mpadded geometry was flattened; its complete visible content was retained.");
                    return renderSequence(n, c);
                case "semantics":
                    return render(semanticPresentation(n), c);
                case "mi":
                case "mn":
                case "mo":
                case "mtext":
                case "ms":
                    return renderToken(n, c);
                case "mspace":
                    return renderSpace(n);
                case "mfenced":
                    return renderFenced(n, c);
                case "mfrac":
                    return renderFraction(n, c);
                case "msub":
                case "msup":
                case "msubsup":
                    return renderScript(n, c);
                case "mmultiscripts":
                    return renderMulti(n, c);
                case "menclose":
                    refuse(n, "FORBIDDEN_ENCLOSURE", "A formula with menclose must remain a MathType object");
                    break;
                case "msqrt":
                case "mroot":
                    refuse(n, "FORBIDDEN_ROOT", "Root structures are forbidden (D1/D2)");
                    break;
                case "mover":
                case "munder":
                case "munderover":
                    refuse(n, "FORBIDDEN_OVER_UNDER", "Limits, captions, and accents are forbidden (D5/D7)");
                    break;
                case "mtable":
                case "mtr":
                case "mtd":
                case "mlabeledtr":
                    refuse(n, "FORBIDDEN_TABLE", "All table structures, including one cell, are forbidden (D9)");
                    break;
                case "mphantom":
                    refuse(n, "HIDDEN_CONTENT", "Hidden content cannot be made visible or silently discarded");
                    break;
                default:
                    refuse(n, "UNSUPPORTED_ELEMENT", "No complete conversion rule for " + n.name);
            }
            return empty();
        }
        function validateRuns(runs) {
            var lastShift = 0, size = 0;
            var lastBaseline = null, pendingLoosePrefix = false;
            markGroupedLimitBoundaries(runs);
            for (var i = 0; i < runs.length; i++) {
                var r = runs[i];
                if (r.kind !== "text") continue;
                size += r.text.length;
                if (size > outputLimit) refuse(r, "OUTPUT_LIMIT", "Text result exceeds the supported size");
                var unsafe = unsafeTextReason(r.text);
                if (unsafe) refuse(r, "UNSAFE_TEXT_CHARACTER", unsafe);
                if (invisibleIndexText.test(r.text)) continue;
                if (r.level !== 0) {
                    if (r.intrinsic && !r.explicitIndex) {
                        if (lastBaseline && (lastBaseline.limitOperator || lastBaseline.groupLimitAtEnd) && !r.followingTokenBase) {
                            refuse(r, "OPERATOR_LIMIT", "A Unicode script/prime captions a large or limit operator (D5)");
                        }
                        if (lastShift === 0) {
                            pendingLoosePrefix = !r.followingTokenBase && !(lastBaseline && lastBaseline.attachable);
                        }
                    } else pendingLoosePrefix = false;
                    if (lastShift !== 0 && lastShift !== r.level) {
                        refuse(r, "ADJACENT_MIXED_SCRIPTS", "Upper and lower indices are adjacent without an ordinary symbol");
                    }
                    lastShift = r.level;
                } else {
                    if ((r.limitOperator || r.groupLimitAtStart) && pendingLoosePrefix) {
                        refuse(r, "OPERATOR_LIMIT", "A Unicode prescript captions a large or limit operator (D5)");
                    }
                    lastBaseline = r;
                    pendingLoosePrefix = false;
                    // Added grouping parentheses cannot separate indices in the source formula.
                    if (!r.generatedFence) lastShift = 0;
                }
            }
        }
        function uprightGreekRuns(runs) {
            // Greek and its combining marks share the same style, including in mixed tokens.
            var alphabet = /[\u00B5\u0370-\u0377\u037A-\u037D\u037F\u0384\u0386\u0388-\u038A\u038C\u038E-\u03A1\u03A3-\u03E1\u03F0-\u03FF\u1D26-\u1D2A\u1D5D-\u1D61\u1D66-\u1D6A\u1DBF\u1F00-\u1FFF\u2126\u213C-\u213F\uAB65]|\uD800[\uDD40-\uDD8E\uDDA0]|\uD834[\uDE00-\uDE45]|\uD835[\uDEA8-\uDFCB]/;
            var marks = /(?:[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u200C-\u200D\u20D0-\u20FF\uFE00-\uFE0F\uFE20-\uFE2F]|\uDB40[\uDD00-\uDDEF])/;
            // The legacy upright set also covers spacing marks, signs and notation.
            // Preserve their existing bold/italic handling without requesting a named Regular face.
            var nonletter = /[\u0374\u0375\u037A\u0384\u03F6\u1F16\u1F17\u1F1E\u1F1F\u1F46\u1F47\u1F4E\u1F4F\u1F58\u1F5A\u1F5C\u1F5E\u1F7E\u1F7F\u1FB5\u1FBD\u1FBF-\u1FC1\u1FC5\u1FCD-\u1FCF\u1FD4\u1FD5\u1FDC-\u1FDF\u1FED-\u1FF1\u1FF5\u1FFD-\u1FFF]|[\uD800\uD834]/;
            var greek = new RegExp("(" + alphabet.source + ")(" + marks.source + "*)", "g");
            var leadingMarks = new RegExp("^" + marks.source + "+");
            var out = [], trailingGreek = null;
            function uprightRun(r, text, greekRegular) {
                var upright = copyRunText(r, text);
                upright.italic = false;
                upright.bold = false;
                if (greekRegular) upright.greekRegular = true;
                return upright;
            }
            for (var i = 0; i < runs.length; i++) {
                var r = runs[i];
                var previous = trailingGreek;
                trailingGreek = null;
                var cursor = 0, match;
                if (previous && previous.level === r.level && (r.level === 0 || previous.owner === r.owner)) {
                    var prefix = leadingMarks.exec(r.text);
                    if (prefix) {
                        // MathML may store an accent in a token of its own.
                        out.push(uprightRun(previous, prefix[0], previous.greekRegular));
                        cursor = prefix[0].length;
                        if (cursor === r.text.length) {
                            trailingGreek = previous;
                            continue;
                        }
                    }
                }
                greek.lastIndex = cursor;
                var glyphs = [], greekRegular = false;
                while ((match = greek.exec(r.text)) !== null) {
                    var letter = match[1];
                    if (letter.charCodeAt(0) === 0xD835) {
                        var offset = letter.charCodeAt(1) - 0xDEA8;
                        // U+1D7CA and U+1D7CB are the two bold digamma characters.
                        if (offset >= 290) letter = "\u03DC\u03DD".charAt(offset - 290);
                        else {
                            var position = offset % 58;
                            // Nabla and partial differential are operators, not Greek letters.
                            if (position === 25 || position === 51) continue;
                            letter = baseLetters.charAt(position);
                        }
                    }
                    var isLetter = !nonletter.test(letter);
                    if (match.index > cursor || isLetter !== greekRegular) {
                        if (glyphs.length) out.push(uprightRun(r, glyphs.join(""), greekRegular));
                        glyphs = [];
                        if (match.index > cursor) out.push(copyRunText(r, r.text.substring(cursor, match.index)));
                        greekRegular = isLetter;
                    }
                    glyphs.push(letter + match[2]);
                    cursor = greek.lastIndex;
                }
                if (glyphs.length) {
                    var last = uprightRun(r, glyphs.join(""), greekRegular);
                    out.push(last);
                    if (cursor === r.text.length) trailingGreek = last;
                }
                if (!cursor) out.push(r);
                else if (cursor < r.text.length) out.push(copyRunText(r, r.text.substring(cursor)));
            }
            return out;
        }

        function serialize(runs) {
            var out = "", italicOpen = false, boldOpen = false, levelOpen = 0, ownerOpen = null;
            var firstLiteral = -1, literalParts = [];
            function output(s, node) {
                if (out.length + s.length > outputLimit) {
                    refuse(node, "OUTPUT_LIMIT", "Serialized text including markup exceeds the supported size");
                }
                out += s;
            }
            // Generated tags do not interrupt the sequence of literal formula characters.
            function tag(s) { output(s, null); }
            function closeItalic() {
                if (italicOpen) { tag("</i>"); italicOpen = false; }
            }
            function closeStyle() {
                closeItalic();
                if (boldOpen) { tag("</b>"); boldOpen = false; }
                if (levelOpen !== 0) { tag(levelOpen > 0 ? "</up>" : "</down>"); levelOpen = 0; }
            }
            for (var i = 0; i < runs.length; i++) {
                var r = runs[i];
                if (r.text === "") continue;
                var level = r.intrinsic ? 0 : r.level;
                if (level !== levelOpen || (level !== 0 && r.owner !== ownerOpen)) {
                    closeStyle();
                    if (level !== 0) {
                        tag(level > 0 ? "<up>" : "<down>");
                        levelOpen = level;
                        ownerOpen = r.owner;
                    }
                }
                if (r.bold !== boldOpen) {
                    closeItalic();
                    if (boldOpen) tag("</b>");
                    if (r.bold) tag("<b>");
                    boldOpen = r.bold;
                }
                if (r.italic !== italicOpen) {
                    if (italicOpen) tag("</i>");
                    if (r.italic) tag("<i>");
                    italicOpen = r.italic;
                }
                output(r.text, r);
                if (firstLiteral < 0 && r.text.indexOf("<") >= 0) firstLiteral = i;
                if (firstLiteral >= 0) literalParts.push(r.text);
            }
            if (firstLiteral >= 0) reservedLiteral(literalParts.join(""), runs[firstLiteral], runs, firstLiteral);
            closeStyle();
            return out;
        }
        function directOutput(result, runs) {
            var text = [], plan = [], last = null, lastOwner = null;
            for (var i = 0; i < runs.length; i++) {
                var r = runs[i];
                if (!r.text) continue;
                var level = r.intrinsic ? 0 : r.level;
                var greekRegular = !!r.greekRegular;
                if (last && last.bold === r.bold && last.italic === r.italic && last.level === level &&
                        !!last.greekRegular === greekRegular && (level === 0 || lastOwner === r.owner)) {
                    last.length += r.text.length;
                } else {
                    last = { length: r.text.length, bold: r.bold, italic: r.italic, level: level };
                    if (greekRegular) last.greekRegular = true;
                    plan.push(last);
                }
                lastOwner = r.owner;
                text.push(r.text);
            }
            result.text = text.join("");
            result.plan = plan;
        }
        try {
            if (parsed.node.name !== "math") refuse(parsed.node, "ROOT_ELEMENT", "The root element must be math");
            checkNamespace(parsed.node);
            prepareDefaults(parsed.node, {}, "default");
            var result = render(parsed.node, { depth: 0, italic: null, bold: false, preserve: "default", token: null });
            validateRuns(result.runs);
            if (!meaningful(result)) refuse(parsed.node, "EMPTY_FORMULA", "No visible formula content remains");
            var runs = uprightGreekRuns(addOperatorSpaces(normalizeIntrinsicScripts(result.runs)));
            var converted = { ok: true, text: serialize(runs), notes: notes, reason: "", path: "" };
            if (direct) directOutput(converted, runs);
            return converted;
        } catch (e) {
            return { ok: false, text: "", reason: String(e.message || e),
                code: e.mtCode || "CONVERSION_ERROR", path: e.mtPath || "/", offset: e.mtOffset, notes: notes };
        }
    }

    // ===== host.js =====
    /*
     * MT-Replacer.jsx host, transport decoding, and persistent per-run logging.
     * ES3-compatible functions; no global InDesign preferences are changed.
     * convertMathML(xml) is supplied by the converter core in the same IIFE.
     */
    var MTR_VERSION = "1.1.17";
    var mtrHostLogFile = null;
    var mtrHostLogProblem = "";
    var mtrHostLogFailures = 0;
    var mtrHostLogFallback = [];
    var mtrHostRunResult = null;

    function mtrHostPad2(value) {
        return value < 10 ? "0" + value : String(value);
    }

    function mtrHostNow() {
        var d = new Date();
        return d.getFullYear() + "-" + mtrHostPad2(d.getMonth() + 1) + "-" +
            mtrHostPad2(d.getDate()) + " " + mtrHostPad2(d.getHours()) + ":" +
            mtrHostPad2(d.getMinutes()) + ":" + mtrHostPad2(d.getSeconds());
    }

    function mtrHostInitLog() {
        mtrHostLogFile = null;
        mtrHostLogProblem = "";
        mtrHostLogFailures = 0;
        mtrHostLogFallback = [];
        var folders = [];
        try {
            if (typeof $ !== "undefined" && $.fileName) {
                var scriptFile = File($.fileName);
                if (scriptFile && scriptFile.parent && scriptFile.parent.exists) folders.push(scriptFile.parent);
            }
        } catch (eScript) {}
        try {
            if (Folder.desktop && Folder.desktop.exists &&
                    (folders.length === 0 || folders[0].fsName !== Folder.desktop.fsName)) {
                folders.push(Folder.desktop);
            }
        } catch (eDesktop) {}
        for (var i = 0; i < folders.length; i++) {
            var candidate = null;
            var opened = false;
            try {
                candidate = File(folders[i].fsName + "/MT-Replacer.log");
                if (!candidate.open("w")) throw new Error(candidate.error || "Cannot overwrite log file");
                opened = true;
                candidate.encoding = "UTF-8";
                candidate.lineFeed = "Windows";
                if (candidate.write("[" + mtrHostNow() + "] MT-Replacer start.\r\n") === false) {
                    throw new Error(candidate.error || "Cannot write log file");
                }
                if (candidate.close() === false) throw new Error(candidate.error || "Cannot close log file");
                opened = false;
                mtrHostLogFile = candidate;
                mtrHostLogProblem = "";
                return true;
            } catch (eLog) {
                mtrHostLogProblem = folders[i].fsName + ": " + String(eLog);
                mtrHostLogFallback.push(mtrHostLogProblem);
            } finally {
                if (opened && candidate) {
                    try { candidate.close(); } catch (eClose) {}
                }
            }
        }
        if (!mtrHostLogProblem) mtrHostLogProblem = "No writable folder for MT-Replacer.log";
        return false;
    }

    function mtrHostLog(message, context) {
        if (!mtrHostLogFile) return false;
        var opened = false;
        try {
            if (!mtrHostLogFile.open("a")) throw new Error(mtrHostLogFile.error || "Cannot append to log file");
            opened = true;
            mtrHostLogFile.encoding = "UTF-8";
            mtrHostLogFile.lineFeed = "Windows";
            var value = typeof message === "string" ? message : message.join("\r\n");
            if (mtrHostLogFile.write("[" + mtrHostNow() + "] " + value + "\r\n") === false) {
                throw new Error(mtrHostLogFile.error || "Cannot write log file");
            }
            if (mtrHostLogFile.close() === false) throw new Error(mtrHostLogFile.error || "Cannot close log file");
            opened = false;
            return true;
        } catch (eLog) {
            mtrHostLogFailures++;
            if (!mtrHostLogProblem) mtrHostLogProblem = (context ? context + ": " : "") + String(eLog);
            return false;
        } finally {
            if (opened) {
                try { mtrHostLogFile.close(); } catch (eClose) {}
            }
        }
    }

    function mtrHostError(code, message) {
        var e = new Error(code + ": " + message);
        e.mtrHostCode = code;
        throw e;
    }

    function mtrHostBytes(value) {
        var parts = [];
        var i;
        if (typeof value === "string") {
            for (i = 0; i < value.length; i++) {
                if (value.charCodeAt(i) > 255) mtrHostError("SOURCE_BYTES", "Input must contain bytes, not decoded Unicode text");
            }
            return value;
        }
        if (!value || typeof value.length !== "number") mtrHostError("SOURCE_BYTES", "Expected a byte string or byte array");
        for (i = 0; i < value.length; i++) {
            var n = value[i];
            if (typeof n !== "number" || !isFinite(n) || n < 0 || n > 255 || Math.floor(n) !== n) {
                mtrHostError("SOURCE_BYTES", "Invalid byte at offset " + i);
            }
            parts.push(String.fromCharCode(n));
        }
        return parts.join("");
    }

    function mtrHostEncodeASCII(text, mode) {
        if (mode === "bytes") return text;
        var out = [];
        for (var i = 0; i < text.length; i++) {
            out.push(mode === "utf16le" ? text.charAt(i) + "\x00" : "\x00" + text.charAt(i));
        }
        return out.join("");
    }

    function mtrHostLineBreakBefore(bytes, offset, mode) {
        var lf = mtrHostEncodeASCII("\n", mode);
        var cr = mtrHostEncodeASCII("\r", mode);
        return offset >= lf.length && (bytes.substr(offset - lf.length, lf.length) === lf ||
            bytes.substr(offset - cr.length, cr.length) === cr);
    }

    function mtrHostLineStart(bytes, offset, mode) {
        if (offset === 0 || mtrHostLineBreakBefore(bytes, offset, mode)) return true;
        var bom = mode === "bytes" ? "\xEF\xBB\xBF" : (mode === "utf16le" ? "\xFF\xFE" : "\xFE\xFF");
        var before = offset - bom.length;
        if (before < 0 || bytes.substr(before, bom.length) !== bom) return false;
        // A later native header may have a BOM of its own after an EPS line break.
        return before === 0 || mtrHostLineBreakBefore(bytes, before, "bytes") ||
            mtrHostLineBreakBefore(bytes, before, "utf16le") || mtrHostLineBreakBefore(bytes, before, "utf16be");
    }

    function mtrHostFindMarker(bytes, patterns, mode, start, lineStartOnly) {
        var found = null;
        for (var i = 0; i < patterns.length; i++) {
            var encoded = mtrHostEncodeASCII(patterns[i], mode);
            var at = bytes.indexOf(encoded, start || 0);
            while (at >= 0 && lineStartOnly && !mtrHostLineStart(bytes, at, mode)) {
                at = bytes.indexOf(encoded, at + 1);
            }
            if (at >= 0 && (!found || at < found.start)) {
                found = { start: at, markerLength: encoded.length, mode: mode };
            }
        }
        return found;
    }

    function mtrHostTransportWhitespace(bytes, at, mode) {
        var code = bytes.charCodeAt(at);
        if (mode === "utf16le") code += bytes.charCodeAt(at + 1) * 256;
        if (mode === "utf16be") code = code * 256 + bytes.charCodeAt(at + 1);
        return code === 32 || code === 9 || code === 13 || code === 10;
    }

    function mtrHostTranslatorEnd(bytes, start, opener, name, mode) {
        if (bytes.substr(start, opener.length) !== opener) return -1;
        var step = mode === "bytes" ? 1 : 2;
        var at = start + opener.length;
        while (mtrHostTransportWhitespace(bytes, at, mode)) at += step;
        return bytes.substr(at, name.length) === name ? at + name.length : -1;
    }

    function mtrHostFindWMFStart(bytes, start, mode) {
        var opener = mtrHostEncodeASCII("<!--", mode);
        var name = mtrHostEncodeASCII("MathType@Translator@", mode);
        for (var at = bytes.indexOf(opener, start); at >= 0; at = bytes.indexOf(opener, at + 1)) {
            var end = mtrHostTranslatorEnd(bytes, at, opener, name, mode);
            if (end >= 0) return { start: at, markerLength: end - at, mode: mode };
        }
        return null;
    }

    function mtrHostFindSourceStart(bytes, ext, start, positions) {
        var modes = ["bytes", "utf16le", "utf16be"];
        var candidates = [];
        var first = -1;
        for (var i = 0; i < modes.length; i++) {
            var candidate = positions[i];
            if (typeof candidate === "undefined" || (candidate && candidate.start < start)) {
                candidate = ext === "eps" ?
                    mtrHostFindMarker(bytes, ["%MathType!MathML!"], modes[i], start, true) :
                    mtrHostFindWMFStart(bytes, start, modes[i]);
                positions[i] = candidate;
            }
            if (candidate) {
                candidates.push(candidate);
                if (first < 0 || candidate.start < first) first = candidate.start;
            }
        }
        if (first < 0) return [];
        var near = [];
        var certain = [];
        for (i = 0; i < candidates.length; i++) {
            candidate = candidates[i];
            if (candidate.start > first + 1) continue;
            // Adjacent offsets can be two UTF-16 interpretations of one marker.
            // Keep the existing BOM preference before trying either one.
            var before3 = candidate.start >= 3 ? bytes.substr(candidate.start - 3, 3) : "";
            var before2 = candidate.start >= 2 ? bytes.substr(candidate.start - 2, 2) : "";
            candidate.bom = before3 === "\xEF\xBB\xBF" ? "utf8" :
                (before2 === "\xFF\xFE" ? "utf16le" : (before2 === "\xFE\xFF" ? "utf16be" : ""));
            if (!candidate.bom && ext === "eps") {
                candidate.bom = bytes.substr(0, 3) === "\xEF\xBB\xBF" ? "utf8" :
                    (bytes.substr(0, 2) === "\xFF\xFE" ? "utf16le" : (bytes.substr(0, 2) === "\xFE\xFF" ? "utf16be" : ""));
            }
            near.push(candidate);
            if (candidate.mode !== "bytes" && candidate.bom === candidate.mode) certain.push(candidate);
        }
        return certain.length ? certain : near;
    }

    function mtrHostEncodedLine(bytes, start, mode) {
        var step = mode === "bytes" ? 1 : 2;
        var cr = mtrHostEncodeASCII("\r", mode);
        var lf = mtrHostEncodeASCII("\n", mode);
        for (var i = start; i < bytes.length; i += step) {
            var unit = bytes.substr(i, step);
            if (unit === cr || unit === lf) {
                var next = i + step;
                if (unit === cr && bytes.substr(next, step) === lf) next += step;
                return { text: bytes.substring(start, i), next: next, hasBreak: true };
            }
        }
        return { text: bytes.substring(start), next: bytes.length, hasBreak: false };
    }

    function mtrHostTransportText(bytes, mode) {
        // Lexical view only: do not decode/validate an arbitrary binary file suffix.
        // One preview code unit corresponds to exactly one or two source bytes.
        // Strict decoding is performed later on the bounded MathML payload.
        if (mode === "bytes") return bytes;
        var out = [];
        for (var i = 0; i + 1 < bytes.length; i += 2) {
            var a = bytes.charCodeAt(i);
            var b = bytes.charCodeAt(i + 1);
            out.push(String.fromCharCode(mode === "utf16le" ? a + b * 256 : a * 256 + b));
        }
        return out.join("");
    }

    function mtrHostTransportState() {
        return { mode: "text", depth: 0, total: 0, end: 0, head: "", tail: "",
            quote: "", subset: 0, resume: "text", commentMatch: 0,
            closing: false, declaration: false, last: "", dtdTail: "" };
    }

    function mtrHostScanTransport(state, text) {
        // Incremental lexical scanner: each new code unit is visited once. It only
        // finds the outer transport delimiter; the XML parser validates the result.
        var endName = "MathType@End@";
        if (state.end) return state.end;
        for (var i = 0; i < text.length; i++) {
            var ch = text.charAt(i);
            state.total++;
            if (state.mode === "text") {
                if (ch === "<") { state.mode = "open"; state.head = "<"; }
                continue;
            }
            if (state.mode === "open") {
                state.head += ch;
                var head = state.head;
                if (head === "<!--") {
                    state.mode = "comment"; state.tail = ""; state.commentMatch = 0; state.resume = "text";
                    continue;
                }
                if (head === "<?") { state.mode = "pi"; state.tail = ""; state.resume = "text"; continue; }
                if (head === "<![CDATA[") { state.mode = "cdata"; state.tail = ""; continue; }
                if (head === "<!DOCTYPE") {
                    state.mode = "doctype"; state.subset = 0; state.quote = ""; state.dtdTail = "";
                    continue;
                }
                if ("<!--".indexOf(head) === 0 || "<?".indexOf(head) === 0 ||
                        "<![CDATA[".indexOf(head) === 0 || "<!DOCTYPE".indexOf(head) === 0) continue;
                state.mode = "tag";
                state.closing = head.substr(0, 2) === "</";
                state.declaration = head.substr(0, 2) === "<!";
                state.quote = "";
                state.last = head.charAt(head.length - 2);
                // The preceding tentative opener contains no quote. Process its
                // final character below, including a possible quote or closing >.
            }
            if (state.mode === "tag") {
                if (state.quote) {
                    if (ch === state.quote) { state.quote = ""; state.last = ch; }
                } else if (ch === "'" || ch === '"') state.quote = ch;
                else if (ch === ">") {
                    if (!state.declaration) {
                        if (state.closing) state.depth--;
                        else if (state.last !== "/") state.depth++;
                    }
                    state.mode = "text";
                } else if (!/[ \t\r\n]/.test(ch)) state.last = ch;
                continue;
            }
            if (state.mode === "doctype") {
                if (state.quote) {
                    if (ch === state.quote) { state.quote = ""; state.dtdTail = ""; }
                    continue;
                }
                state.dtdTail = (state.dtdTail + ch).slice(-4);
                if (state.dtdTail === "<!--") {
                    state.mode = "comment"; state.tail = ""; state.commentMatch = 0; state.resume = "doctype";
                } else if (state.dtdTail.slice(-2) === "<?") {
                    state.mode = "pi"; state.tail = ""; state.resume = "doctype";
                } else if (ch === "'" || ch === '"') { state.quote = ch; state.dtdTail = ""; }
                else if (ch === "[") state.subset++;
                else if (ch === "]") state.subset--;
                else if (ch === ">" && state.subset === 0) state.mode = "text";
                continue;
            }
            if (state.mode === "comment") {
                if (state.commentMatch >= 0 && state.commentMatch < endName.length) {
                    if (state.commentMatch === 0 && /[ \t\r\n]/.test(ch)) {
                        // Leading whitespace in the comment is not part of its name.
                    } else if (ch === endName.charAt(state.commentMatch)) state.commentMatch++;
                    else state.commentMatch = -1;
                }
                state.tail = (state.tail + ch).slice(-3);
                if (state.tail === "-->") {
                    if (state.resume === "text" && state.depth === 0 && state.commentMatch === endName.length) {
                        state.end = state.total;
                        return state.end;
                    }
                    state.mode = state.resume;
                    state.dtdTail = "";
                }
                continue;
            }
            if (state.mode === "pi") {
                state.tail = (state.tail + ch).slice(-2);
                if (state.tail === "?>") { state.mode = state.resume; state.dtdTail = ""; }
                continue;
            }
            if (state.mode === "cdata") {
                state.tail = (state.tail + ch).slice(-3);
                if (state.tail === "]]>") state.mode = "text";
            }
        }
        return 0;
    }

    function mtrHostTransportEnd(bytes, start, mode) {
        var step = mode === "bytes" ? 1 : 2;
        var state = mtrHostTransportState();
        for (var from = start; from < bytes.length; from += 4096) {
            var chunk = bytes.substring(from, from + 4096);
            var end = mtrHostScanTransport(state, mtrHostTransportText(chunk, mode));
            if (end) return start + end * step;
        }
        return -1;
    }

    function mtrHostExtractTransport(bytes, ext, marker, notes, info) {
        var mode = marker.mode;
        var endByte;
        if (ext === "wmf") {
            if (!mtrHostFindMarker(bytes, ["MathType@End@"], mode, marker.start + marker.markerLength, false)) {
                mtrHostError("MATHTYPE_END", "MathType end comment was not found in WMF");
            }
            endByte = mtrHostTransportEnd(bytes, marker.start, mode);
            if (endByte < 0) mtrHostError("MATHTYPE_END", "Complete outer MathType end comment was not found in WMF");
            return { bytes: bytes.substring(marker.start, endByte), nextByte: endByte, packed: null };
        }

        // Restore the byte stream before scanning syntax. Contiguous comments can
        // carry additional frames. Consume a whole frame before looking for them.
        var block = marker.block;
        var line = marker.line || 0;
        var start = marker.offset || 0;
        if (!block) {
            var header = mtrHostEncodedLine(bytes, marker.start, mode);
            if (!header.hasBreak) mtrHostError("MATHTYPE_PAYLOAD", "EPS MathType marker has no following payload");
            block = mtrHostJoinEPSComments(bytes, header.next, mode);
        }
        endByte = mtrHostTransportEnd(block.bytes, start, mode);
        if (endByte < 0) mtrHostError("MATHTYPE_END", "Complete outer MathType end comment was not found in the EPS comment block");

        var step = mode === "bytes" ? 1 : 2;
        var bang = mtrHostEncodeASCII("!", mode);
        info.packedEPS = block.bytes.substr(endByte, bang.length) === bang;
        // The exclamation mark can be the first byte of the next comment line.
        var frameEnd = endByte + (info.packedEPS ? bang.length : 0);
        var firstLine = line;
        while (block.lineEnds[line] < frameEnd) line++;
        var tail = block.bytes.substring(frameEnd, block.lineEnds[line]);
        if (tail.length % step || /[^ \t]/.test(mtrHostTransportText(tail, mode))) {
            mtrHostError("SOURCE_XML_TRAILING", "Unexpected text follows the MathType end marker on its EPS line");
        }
        if (info.packedEPS) notes.push("MathType EPS terminator (!) was removed after the closing transport comment.");
        notes.push("EPS payload joined from " + (line - firstLine + 1) + " comment lines: removed one leading % and the physical line breaks before decoding.");
        return { bytes: block.bytes.substring(start, endByte), nextByte: block.rawStarts[line + 1],
            packed: mtrHostNextPackedEPS(block, line + 1, marker) };
    }

    function mtrHostSkipEPSInlineSpace(text, pos) {
        while (text.charAt(pos) === " " || text.charAt(pos) === "\t") pos++;
        return pos;
    }

    function mtrHostEPSUsesAlphabet(text, first, end, alphabet) {
        for (var i = first; i < end; i++) {
            if (alphabet.indexOf(text.charAt(i)) < 0) return false;
        }
        return true;
    }

    function mtrHostEmptyEPSWrapper(text) {
        var end = text.indexOf("?>");
        if (end < 0 || text.substr(0, 5) !== "<?xml") return false;
        var pos = mtrHostSkipEPSInlineSpace(text, 5);
        if (text.substr(pos, 7) !== "version") return false;
        pos = mtrHostSkipEPSInlineSpace(text, pos + 7);
        if (text.charAt(pos) !== "=") return false;
        pos = mtrHostSkipEPSInlineSpace(text, pos + 1);
        var quote = text.charAt(pos);
        if ((quote !== '"' && quote !== "'") || text.substr(pos + 1, 4) !== "1.0" + quote ||
                mtrHostSkipEPSInlineSpace(text, pos + 5) !== end) return false;

        var translator = "<!--MathType@Translator@";
        var clipboard = "@MathML2(Clipboard).tdl@MathML2.0(Clipboard)@-->";
        pos = mtrHostSkipEPSInlineSpace(text, end + 2);
        if (text.substr(pos, translator.length) !== translator) return false;
        var first = pos + translator.length;
        var delimiter = text.indexOf("@", first);
        var second = text.indexOf("@", delimiter + 1);
        var digits = "0123456789";
        if (delimiter <= first || second <= delimiter + 1 ||
                !mtrHostEPSUsesAlphabet(text, first, delimiter, digits) ||
                !mtrHostEPSUsesAlphabet(text, delimiter + 1, second, digits) ||
                text.substr(second, clipboard.length) !== clipboard) return false;
        pos = mtrHostSkipEPSInlineSpace(text, second + clipboard.length);
        return text.substring(pos) === "<!--MathType@End@" + text.substring(first, second) + "@-->";
    }

    function mtrHostSplitEPS(bytes, marker, frameNextByte) {
        // The short header carries the formula. DSC and MTEF separate it from
        // the empty clipboard translator wrapper in these EPS files.
        if (marker.mode !== "bytes" || marker.block) return null;
        var header = mtrHostEncodedLine(bytes, marker.start, "bytes");
        if (!header.hasBreak || header.text !== "%MathType!MathML!") return null;
        // Keep the split layout in the outer header, allowing ordinary DSC comments before it.
        var fileHeader = mtrHostEncodedLine(bytes, 0, "bytes");
        var headerText = fileHeader.text;
        if (headerText.substr(0, 3) === "\xEF\xBB\xBF") headerText = headerText.substring(3);
        if (headerText.indexOf("%!PS-Adobe-") !== 0 || headerText.indexOf(" EPSF-") < 0) {
            return { rejected: "standalone MathML is outside the outer EPS header" };
        }
        var beforeMarker = fileHeader.next;
        while (beforeMarker < marker.start) {
            var preceding = mtrHostEncodedLine(bytes, beforeMarker, "bytes");
            var commentAt = mtrHostSkipEPSInlineSpace(preceding.text, 0);
            var prefix = preceding.text.substring(commentAt);
            if (prefix && (prefix.charAt(0) !== "%" || prefix.substr(0, 2) === "%!" ||
                    (prefix.substr(0, 2) === "%%" &&
                    prefix.substr(mtrHostSkipEPSInlineSpace(prefix, 2), 5) === "Begin"))) break;
            beforeMarker = preceding.next;
        }
        if (beforeMarker !== marker.start) return { rejected: "standalone MathML is outside the outer EPS header" };
        var boxMarker = "%%BoundingBox:";
        var box = mtrHostFindMarker(bytes, [boxMarker], "bytes", header.next, true);
        if (!box || box.start <= header.next || box.start >= frameNextByte) return { rejected: "no DSC BoundingBox within the transport frame" };

        // Walk physical records without regex splitting or backreferences.
        var line = mtrHostEncodedLine(bytes, box.start, "bytes");
        var pos = boxMarker.length;
        for (var field = 0; field < 4; field++) {
            var start = mtrHostSkipEPSInlineSpace(line.text, pos);
            if (start === pos) return { rejected: "DSC BoundingBox spacing" };
            var digit = line.text.charAt(start) === "-" ? start + 1 : start;
            pos = digit;
            while (pos < line.text.length && "0123456789".indexOf(line.text.charAt(pos)) >= 0) pos++;
            if (pos === digit) return { rejected: "DSC BoundingBox coordinate" };
        }
        if (mtrHostSkipEPSInlineSpace(line.text, pos) !== line.text.length) return { rejected: "DSC BoundingBox tail" };
        line = mtrHostEncodedLine(bytes, line.next, "bytes");
        var creator = "%%Creator:";
        var creatorStart = mtrHostSkipEPSInlineSpace(line.text, creator.length);
        if (line.text.substr(0, creator.length) !== creator || creatorStart === creator.length ||
                line.text.substr(creatorStart, 8) !== "MathType" ||
                mtrHostSkipEPSInlineSpace(line.text, creatorStart + 8) !== line.text.length) return { rejected: "DSC Creator" };
        while (line.next < frameNextByte && line.text.substr(0, 2) === "%%" && line.text !== "%%EndComments") {
            line = mtrHostEncodedLine(bytes, line.next, "bytes");
        }
        if (line.text !== "%%EndComments") return { rejected: "DSC EndComments" };
        line = mtrHostEncodedLine(bytes, line.next, "bytes");
        if (line.text !== "%MathType!MTEF!1!1!+-") return { rejected: "MTEF header" };

        var alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-";
        var foundChecksum = false;
        while (line.next < frameNextByte && !foundChecksum) {
            line = mtrHostEncodedLine(bytes, line.next, "bytes");
            var bang = line.text.indexOf("!", 1);
            var bodyEnd = bang < 0 ? line.text.length : bang;
            if (line.text.charAt(0) !== "%" || !mtrHostEPSUsesAlphabet(line.text, 1, bodyEnd, alphabet)) return { rejected: "MTEF data line" };
            if (bang < 0) {
                if (bodyEnd <= 1) return { rejected: "empty MTEF data line" };
            } else {
                if (bang + 6 !== line.text.length || line.text.charAt(bang + 5) !== "!" ||
                        !mtrHostEPSUsesAlphabet(line.text, bang + 1, bang + 5, "0123456789ABCDEFabcdef")) return { rejected: "MTEF checksum field" };
                foundChecksum = true;
            }
        }
        var companionStart = line.next;
        var companionHeader = mtrHostEncodedLine(bytes, companionStart, "bytes");
        if (!foundChecksum || companionStart >= frameNextByte ||
                companionHeader.text !== "%MathType!MathML!1!1!+-") return { rejected: "numbered MathML header after MTEF" };

        var metadata;
        try { metadata = mtrHostExtractTransport(bytes, "eps", { start: companionStart, mode: "bytes" }, [], {}); }
        catch (eMetadata) { return { rejected: "numbered MathML transport: " + String(eMetadata) }; }
        if (metadata.nextByte !== frameNextByte) return { rejected: "different outer end marker" };
        if (!mtrHostEmptyEPSWrapper(metadata.bytes)) return { rejected: "numbered MathML section is not a recognized empty wrapper" };

        var block = mtrHostJoinEPSComments(bytes.substring(0, box.start), header.next, "bytes");
        if (block.rawStarts[block.rawStarts.length - 1] !== box.start) return { rejected: "non-comment line before DSC" };
        return { bytes: block.bytes, nextByte: metadata.nextByte, packed: metadata.packed };
    }

    function mtrHostNextPackedEPS(block, line, marker) {
        var mode = marker.mode;
        var step = mode === "bytes" ? 1 : 2;
        var opener = mtrHostEncodeASCII("<!--", mode);
        var name = mtrHostEncodeASCII("MathType@Translator@", mode);
        var declaration = mtrHostEncodeASCII("<?xml", mode);
        var packedVersion = mtrHostEncodeASCII("version=", mode);
        var declarationEnd = mtrHostEncodeASCII("?>", mode);
        var close = -2;
        for (; line < block.lineEnds.length; line++) {
            var start = line ? block.lineEnds[line - 1] : 0;
            var at = start;
            while (at < block.lineEnds[line] && mtrHostTransportWhitespace(block.bytes, at, mode)) at += step;
            if (at >= block.lineEnds[line]) continue;
            var frameStart = at;
            // Probe past an optional UTF-8 BOM, retaining it in the bytes sent to the decoder.
            if (mode === "bytes" && block.bytes.substr(at, 3) === "\xEF\xBB\xBF") {
                at += 3;
                while (mtrHostTransportWhitespace(block.bytes, at, mode)) at += step;
            }
            var comment = at;
            var after = at + declaration.length;
            if (block.bytes.substr(at, declaration.length) === declaration &&
                    (mtrHostTransportWhitespace(block.bytes, after, mode) ||
                    block.bytes.substr(after, packedVersion.length) === packedVersion)) {
                // MathType can put its translator comment after the declaration.
                // Cache the next closing PI delimiter across lines with the same candidate.
                if (close !== -1 && close < after) close = block.bytes.indexOf(declarationEnd, after);
                if (close < 0) continue;
                comment = close + declarationEnd.length;
                while (mtrHostTransportWhitespace(block.bytes, comment, mode)) comment += step;
            }
            if (mtrHostTranslatorEnd(block.bytes, comment, opener, name, mode) >= 0) {
                return { start: block.rawStarts[line] + step + frameStart - start, offset: frameStart,
                    block: block, line: line, mode: mode, bom: marker.bom };
            }
        }
        return null;
    }

    function mtrHostJoinEPSComments(bytes, pos, mode) {
        var percent = mtrHostEncodeASCII("%", mode);
        var pieces = [];
        var lineEnds = [];
        var rawStarts = [];
        var length = 0;
        while (bytes.substr(pos, percent.length) === percent) {
            var line = mtrHostEncodedLine(bytes, pos, mode);
            var part = line.text.substring(percent.length);
            pieces.push(part);
            length += part.length;
            lineEnds.push(length);
            rawStarts.push(pos);
            pos = line.next;
        }
        rawStarts.push(pos);
        return { bytes: pieces.join(""), lineEnds: lineEnds, rawStarts: rawStarts };
    }

    function mtrHostStrictUTF8(bytes) {
        var out = [];
        for (var i = 0; i < bytes.length;) {
            var start = i;
            var a = bytes.charCodeAt(i++);
            var cp;
            var needed;
            var minimum;
            if (a <= 0x7F) {
                out.push(String.fromCharCode(a));
                continue;
            }
            if (a >= 0xC2 && a <= 0xDF) { cp = a & 31; needed = 1; minimum = 0x80; }
            else if (a >= 0xE0 && a <= 0xEF) { cp = a & 15; needed = 2; minimum = 0x800; }
            else if (a >= 0xF0 && a <= 0xF4) { cp = a & 7; needed = 3; minimum = 0x10000; }
            else mtrHostError("SOURCE_UTF8", "Invalid UTF-8 leading byte at offset " + start);
            if (i + needed > bytes.length) mtrHostError("SOURCE_UTF8", "Truncated UTF-8 sequence at offset " + start);
            for (var j = 0; j < needed; j++) {
                var b = bytes.charCodeAt(i++);
                if (b < 0x80 || b > 0xBF) mtrHostError("SOURCE_UTF8", "Invalid UTF-8 continuation at offset " + (i - 1));
                cp = cp * 64 + (b & 63);
            }
            if (cp < minimum || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF)) {
                mtrHostError("SOURCE_UTF8", "Invalid UTF-8 scalar value at offset " + start);
            }
            if (cp <= 0xFFFF) out.push(String.fromCharCode(cp));
            else {
                cp -= 0x10000;
                out.push(String.fromCharCode(0xD800 + Math.floor(cp / 1024), 0xDC00 + (cp % 1024)));
            }
        }
        return out.join("");
    }

    function mtrHostStrictUTF16(bytes, mode) {
        if (bytes.length % 2 !== 0) mtrHostError("SOURCE_UTF16", "Odd number of bytes in UTF-16 payload");
        var out = [];
        for (var i = 0; i < bytes.length; i += 2) {
            var a = bytes.charCodeAt(i);
            var b = bytes.charCodeAt(i + 1);
            var unit = mode === "utf16le" ? a + b * 256 : a * 256 + b;
            if (unit >= 0xD800 && unit <= 0xDBFF) {
                if (i + 3 >= bytes.length) mtrHostError("SOURCE_UTF16", "Unpaired high surrogate at byte " + i);
                var c = bytes.charCodeAt(i + 2);
                var d = bytes.charCodeAt(i + 3);
                var low = mode === "utf16le" ? c + d * 256 : c * 256 + d;
                if (low < 0xDC00 || low > 0xDFFF) mtrHostError("SOURCE_UTF16", "Unpaired high surrogate at byte " + i);
                out.push(String.fromCharCode(unit, low));
                i += 2;
            } else if (unit >= 0xDC00 && unit <= 0xDFFF) {
                mtrHostError("SOURCE_UTF16", "Unpaired low surrogate at byte " + i);
            } else out.push(String.fromCharCode(unit));
        }
        return out.join("");
    }

    function mtrHostSkipPayloadBOM(text, pos, byteInfo) {
        if (byteInfo && text.substr(pos, 3) === "\xEF\xBB\xBF") {
            byteInfo.utf8BOM = true;
            return pos + 3;
        }
        return text.charAt(pos) === "\uFEFF" ? pos + 1 : pos;
    }

    function mtrHostPayloadStart(text, byteInfo) {
        var start = mtrHostSkipPayloadBOM(text, 0, byteInfo);
        var first = start;
        while (/[ \t\r\n]/.test(text.charAt(first))) first++;
        if (!/^<!--[ \t\r\n]*MathType@Translator@/.test(text.substring(first))) {
            return { start: start, framing: "" };
        }
        var frame = mtrHostXMLToken(text, first);
        var pos = frame.end;
        // An adjacent line ending can separate the transport header from the XML.
        if (text.substr(pos, 2) === "\r\n") pos += 2;
        else if (text.charAt(pos) === "\r" || text.charAt(pos) === "\n") pos++;
        return { start: mtrHostSkipPayloadBOM(text, pos, byteInfo), framing: text.substring(first, frame.end) };
    }

    function mtrHostDeclaredEncoding(text, byteInfo) {
        // Only the XML declaration at the document start may select the decoder.
        var pos = mtrHostPayloadStart(text, byteInfo).start;
        if (!/^<\?xml(?:[ \t\r\n]|(?=version=))/.test(text.substring(pos))) return "";
        var token = mtrHostXMLToken(text, pos);
        var declaration = text.substring(pos + 5, token.end - 2);
        var at = 0;
        var encoding = "";
        var seenEncoding = false;
        while (at < declaration.length) {
            while (at < declaration.length && /[ \t\r\n]/.test(declaration.charAt(at))) at++;
            if (at >= declaration.length) break;
            var nameMatch = /^[A-Za-z_:][A-Za-z0-9._:-]*/.exec(declaration.substring(at));
            if (!nameMatch) mtrHostError("SOURCE_DECLARATION", "Malformed XML declaration attribute");
            var name = nameMatch[0];
            at += name.length;
            while (at < declaration.length && /[ \t\r\n]/.test(declaration.charAt(at))) at++;
            if (declaration.charAt(at++) !== "=") mtrHostError("SOURCE_DECLARATION", "Missing '=' in XML declaration");
            while (at < declaration.length && /[ \t\r\n]/.test(declaration.charAt(at))) at++;
            var quote = declaration.charAt(at++);
            if (quote !== "'" && quote !== '"') mtrHostError("SOURCE_DECLARATION", "Unquoted XML declaration attribute");
            var close = declaration.indexOf(quote, at);
            if (close < 0) mtrHostError("SOURCE_DECLARATION", "Unclosed XML declaration attribute");
            if (name === "encoding") {
                if (seenEncoding) mtrHostError("SOURCE_DECLARATION", "Repeated encoding declaration");
                encoding = declaration.substring(at, close).toLowerCase().replace(/_/g, "-");
                seenEncoding = true;
            }
            at = close + 1;
            if (at < declaration.length && !/[ \t\r\n]/.test(declaration.charAt(at))) {
                mtrHostError("SOURCE_DECLARATION", "Missing whitespace between XML declaration attributes");
            }
        }
        return encoding;
    }

    function mtrHostDecodeLegacy(bytes, encoding) {
        var map = encoding === "windows-1251" ? MTR_HOST_CP1251 : MTR_HOST_CP1252;
        var out = [];
        for (var i = 0; i < bytes.length; i++) {
            var value = bytes.charCodeAt(i);
            if (value < 128) out.push(String.fromCharCode(value));
            else {
                var character = map.charAt(value - 128);
                if (character === "\uFFFD") mtrHostError("SOURCE_ENCODING", "Undefined " + encoding + " byte at offset " + i);
                out.push(character);
            }
        }
        return out.join("");
    }

    function mtrHostDecodePayload(bytes, mode, notes, info) {
        var observedBOM = info.bom;
        var text;
        var declared;
        if (observedBOM && observedBOM !== (mode === "bytes" ? "utf8" : mode)) {
            mtrHostError("SOURCE_ENCODING", "Observed BOM conflicts with the MathType marker encoding");
        }
        if (mode === "utf16le" || mode === "utf16be") {
            text = mtrHostStrictUTF16(bytes, mode);
            declared = mtrHostDeclaredEncoding(text);
            info.declared = declared;
            if (declared && declared !== "utf-16" && declared !== "utf16" &&
                    declared !== (mode === "utf16le" ? "utf-16le" : "utf-16be") && declared !== mode) {
                mtrHostError("SOURCE_ENCODING", "Declared encoding conflicts with observed UTF-16 marker encoding");
            }
            info.encoding = mode === "utf16le" ? "UTF-16LE" : "UTF-16BE";
            notes.push("Source decoded as " + info.encoding + ".");
            return text;
        }
        declared = mtrHostDeclaredEncoding(bytes, info);
        info.declared = declared;
        if (info.utf8BOM) info.bom = "utf8";
        if (info.bom === "utf8" && declared && declared !== "utf-8" && declared !== "utf8") {
            mtrHostError("SOURCE_ENCODING", "Declared encoding conflicts with observed UTF-8 BOM");
        }
        if (declared === "cp1251" || declared === "windows1251") declared = "windows-1251";
        if (declared === "cp1252" || declared === "windows1252") declared = "windows-1252";
        if (declared === "windows-1251" || declared === "windows-1252") {
            text = mtrHostDecodeLegacy(bytes, declared);
            info.encoding = declared;
            notes.push("Source decoded using explicit " + declared + " declaration.");
            return text;
        }
        if (declared && declared !== "utf-8" && declared !== "utf8" && declared !== "us-ascii" && declared !== "ascii") {
            mtrHostError("SOURCE_ENCODING", "Unsupported or conflicting declared encoding: " + declared);
        }
        if (declared === "us-ascii" || declared === "ascii") {
            for (var i = 0; i < bytes.length; i++) {
                if (bytes.charCodeAt(i) > 127) mtrHostError("SOURCE_ENCODING", "Non-ASCII byte in explicitly ASCII payload");
            }
        }
        text = mtrHostStrictUTF8(bytes);
        info.encoding = declared === "us-ascii" || declared === "ascii" ? "US-ASCII" : "UTF-8";
        notes.push("Source decoded as strict UTF-8 (ASCII is included).");
        return text;
    }

    function mtrHostXMLToken(text, start) {
        var end;
        if (text.substr(start, 4) === "<!--") {
            end = text.indexOf("-->", start + 4);
            if (end < 0) mtrHostError("SOURCE_XML", "Unclosed XML comment");
            return { kind: "comment", end: end + 3 };
        }
        if (text.substr(start, 9) === "<![CDATA[") {
            end = text.indexOf("]]>", start + 9);
            if (end < 0) mtrHostError("SOURCE_XML", "Unclosed CDATA section");
            return { kind: "cdata", end: end + 3 };
        }
        if (text.substr(start, 2) === "<?") {
            end = text.indexOf("?>", start + 2);
            if (end < 0) mtrHostError("SOURCE_XML", "Unclosed processing instruction");
            return { kind: "pi", end: end + 2 };
        }
        var quote = "";
        var subsetDepth = 0;
        var isDoctype = text.substr(start, 9) === "<!DOCTYPE";
        for (var i = start + 1; i < text.length; i++) {
            var ch = text.charAt(i);
            if (quote) {
                if (ch === quote) quote = "";
                continue;
            }
            if (isDoctype && (text.substr(i, 4) === "<!--" || text.substr(i, 2) === "<?")) {
                i = mtrHostXMLToken(text, i).end - 1;
                continue;
            }
            if (ch === "'" || ch === '"') { quote = ch; continue; }
            if (isDoctype && ch === "[") { subsetDepth++; continue; }
            if (isDoctype && ch === "]") { subsetDepth--; continue; }
            if (ch === ">" && subsetDepth === 0) {
                return { kind: isDoctype ? "doctype" : "tag", end: i + 1 };
            }
        }
        mtrHostError("SOURCE_XML", "Unclosed XML tag or declaration");
    }

    // Packed EPS output from MathType merges these start-tag names and attribute
    // names. The table also covers tags rejected later by the MathML policy.
    var MTR_EPS_JOINED_TAGS = {
        "$mathdisplay": ["math", "display"],
        "$mfracbevelled": ["mfrac", "bevelled"],
        "$mstylebevelled": ["mstyle", "bevelled"],
        "$mstyledisplaystyle": ["mstyle", "displaystyle"],
        "$mstylescriptlevel": ["mstyle", "scriptlevel"],
        "$mstylemathsize": ["mstyle", "mathsize"],
        "$mstylemathvariant": ["mstyle", "mathvariant"],
        "$menclosenotation": ["menclose", "notation"],
        "$moveraccent": ["mover", "accent"],
        "$munderaccentunder": ["munder", "accentunder"],
        "$mtablecolumnalign": ["mtable", "columnalign"],
        "$mtrcolumnalign": ["mtr", "columnalign"],
        "$mtdcolumnalign": ["mtd", "columnalign"]
    };
    var MTR_EPS_JOINED_ATTRIBUTES = {
        "$math/display/xmlns": true,
        "$mstyle/mathsize/displaystyle": true,
        "$mstyle/mathvariant/mathsize": true
    };

    function mtrHostRepairPackedEPSTag(markup) {
        var opening = /^<([A-Za-z]+)/.exec(markup);
        if (!opening) return markup;
        var tag = opening[1];
        var pos = opening[0].length;
        var boundary = markup.charAt(pos);
        if (!boundary || " \t\r\n=/>".indexOf(boundary) < 0) return markup;
        var joined = MTR_EPS_JOINED_TAGS["$" + tag];
        if (joined && boundary === "=") {
            tag = joined[0];
            markup = "<" + tag + " " + joined[1] + markup.substring(pos);
            pos = tag.length + 1;
        }
        if (tag !== "math" && tag !== "mstyle") return markup;
        // Examine attribute boundaries outside quotes only. Unknown combinations
        // are left to the strict XML parser, including duplicate attributes.
        var attribute = /([ \t\r\n]*)([A-Za-z_][A-Za-z0-9_.:-]*)[ \t\r\n]*=[ \t\r\n]*(["'])/g;
        var previous = "";
        var copied = 0;
        var pieces = [];
        while (pos < markup.length) {
            attribute.lastIndex = pos;
            var field = attribute.exec(markup);
            if (!field || field.index !== pos) break;
            var end = markup.indexOf(field[3], attribute.lastIndex);
            if (end < 0) break;
            if (!field[1] && MTR_EPS_JOINED_ATTRIBUTES["$" + tag + "/" + previous + "/" + field[2]] === true) {
                pieces.push(markup.substring(copied, pos), " ");
                copied = pos;
            }
            previous = field[2];
            pos = end + 1;
        }
        if (!pieces.length) return markup;
        pieces.push(markup.substring(copied));
        return pieces.join("");
    }

    function mtrHostRepairExporterTags(text, notes, packedEPS) {
        var out = [];
        var from = 0;
        var count = 0;
        while (from < text.length) {
            var at = text.indexOf("<", from);
            if (at < 0) { out.push(text.substring(from)); break; }
            out.push(text.substring(from, at));
            var token = mtrHostXMLToken(text, at);
            var markup = text.substring(at, token.end);
            if (token.kind === "tag" && markup.substr(0, 2) !== "</" && markup.substr(0, 2) !== "<!") {
                var repaired = markup.replace(/^(<(?:[A-Za-z_][A-Za-z0-9._-]*:)?)(math|mrow|mtext|mi|mn|mo|msup|msub)(xmlns|mathvariant|stretchy)=/,
                    function (match, start, name, attribute) {
                        var known = attribute === "xmlns" ? name !== "msup" && name !== "msub" :
                            (attribute === "mathvariant" ? name !== "math" && name !== "mtext" : name !== "math");
                        return known ? start + name + " " + attribute + "=" : match;
                    });
                if (packedEPS) repaired = mtrHostRepairPackedEPSTag(repaired);
                if (repaired !== markup) { count++; markup = repaired; }
            } else if (token.kind === "pi" && markup.substr(0, 13) === "<?xmlversion=") {
                markup = "<?xml version=" + markup.substring(13);
                count++;
            }
            out.push(markup);
            from = token.end;
        }
        if (count) notes.push("Repaired " + count + " known exporter tag/declaration spacing defect(s).");
        return out.join("");
    }

    function mtrHostCheckTransportComment(markup) {
        var parsed = parseXMLMathML(markup + "<math/>");
        if (!parsed.ok) mtrHostError("SOURCE_XML", "Invalid MathType transport comment: " + parsed.reason);
    }

    function mtrHostMathXML(text) {
        var payload = mtrHostPayloadStart(text);
        var hasTranslator = !!payload.framing;
        if (hasTranslator) mtrHostCheckTransportComment(payload.framing);
        var pos = payload.start;
        var rootStart = -1;
        var rootEnd = -1;
        var stack = [];
        var payloadEnd = text.length;
        while (pos < text.length) {
            var at = text.indexOf("<", pos);
            if (at < 0) at = text.length;
            if ((rootStart < 0 || rootEnd >= 0) && /[^ \t\r\n]/.test(text.substring(pos, at))) {
                mtrHostError("SOURCE_XML_TRAILING", "Significant text outside the formula root");
            }
            if (at >= text.length) break;
            var token = mtrHostXMLToken(text, at);
            var markup = text.substring(at, token.end);
            if (token.kind === "doctype") {
                if (rootEnd >= 0) mtrHostError("SOURCE_XML", "DOCTYPE after the formula root");
            } else if (token.kind === "pi") {
                if (rootStart < 0 && at !== payload.start && /^<\?xml(?:[ \t\r\n]|\?>)/.test(markup)) {
                    mtrHostError("SOURCE_DECLARATION", "XML declaration is permitted only at the beginning of the XML payload");
                }
            } else if (token.kind === "comment") {
                if ((rootStart < 0 || rootEnd >= 0) && /^<!--[ \t\r\n]*MathType@Translator@/.test(markup)) {
                    if (hasTranslator || rootEnd >= 0) {
                        mtrHostError("MATHTYPE_END", "A new MathType block starts before the outer end marker of the previous block");
                    }
                    mtrHostCheckTransportComment(markup);
                    hasTranslator = true;
                }
                if (rootEnd >= 0 && /^<!--[ \t\r\n]*MathType@End@/.test(markup)) {
                    mtrHostCheckTransportComment(markup);
                    payloadEnd = at;
                }
            } else if (token.kind === "tag") {
                if (markup.substr(0, 2) === "<!") mtrHostError("SOURCE_XML", "Unsupported XML declaration");
                var close = /^<\/\s*([^\s>]+)\s*>$/.exec(markup);
                var open = /^<([^\s\/>]+)(?:[\s\/>])/.exec(markup);
                if (close) {
                    if (rootStart < 0 || rootEnd >= 0 || stack.length === 0 || stack[stack.length - 1] !== close[1]) {
                        mtrHostError("SOURCE_XML", "Unexpected or mismatched closing tag " + close[1]);
                    }
                    stack.pop();
                    if (stack.length === 0) rootEnd = token.end;
                } else if (open) {
                    var name = open[1];
                    var colon = name.lastIndexOf(":");
                    var local = colon >= 0 ? name.substring(colon + 1) : name;
                    if (rootEnd >= 0) mtrHostError("SOURCE_XML_ROOTS", "More than one XML element outside the formula root");
                    if (rootStart < 0) {
                        if (local !== "math") mtrHostError("SOURCE_XML_ROOT", "Expected math root, found " + name);
                        rootStart = at;
                    }
                    if (!/\/\s*>$/.test(markup)) stack.push(name);
                    else if (stack.length === 0) rootEnd = token.end;
                } else mtrHostError("SOURCE_XML", "Malformed XML tag");
            } else if (token.kind === "cdata" && (rootStart < 0 || rootEnd >= 0)) {
                mtrHostError("SOURCE_XML", "CDATA outside the formula root");
            }
            pos = token.end;
        }
        if (rootStart < 0) mtrHostError("SOURCE_XML_ROOT", "MathML math root was not found");
        if (rootEnd < 0 || stack.length) mtrHostError("SOURCE_XML", "MathML math root is not closed");
        return text.substring(payload.start, payloadEnd);
    }

    function mtrHostInvalidSourceXML(source) {
        var parsed = parseXMLMathML(source.xml);
        if (parsed.ok) return null;
        source.transport.code = parsed.code;
        source.transport.reason = parsed.reason;
        return { ok: false, xml: "", stage: "xml", reason: parsed.reason,
            code: parsed.code, path: parsed.path, offset: parsed.offset,
            notes: source.notes, transport: source.transport, attempts: source.attempts,
            preview: mtrHostSourcePreview(source.xml) };
    }

    function mtrHostDecodeSourceCandidates(bytes, ext, candidates, attempts) {
        var decoded = [];
        var firstFailure = null;
        for (var i = 0; i < candidates.length; i++) {
            var attemptNotes = [];
            var marker = candidates[i];
            var attempt = { mode: marker.mode, markerByte: marker.start, bom: marker.bom };
            var text = null;
            attempts.push(attempt);
            try {
                var payload = mtrHostExtractTransport(bytes, ext, marker, attemptNotes, attempt);
                attempt.payloadBytes = payload.bytes.length;
                text = mtrHostDecodePayload(payload.bytes, marker.mode, attemptNotes, attempt);
                text = mtrHostRepairExporterTags(text, attemptNotes, attempt.packedEPS);
                var xml;
                try { xml = mtrHostMathXML(text); }
                catch (trailing) {
                    if (ext !== "eps" || trailing.mtrHostCode !== "SOURCE_XML_TRAILING") throw trailing;
                    var split = mtrHostSplitEPS(bytes, marker, payload.nextByte);
                    if (!split) {
                        attemptNotes.push("Split EPS layout was rejected: no standalone MathML header at the selected marker.");
                        throw trailing;
                    }
                    if (split.rejected) {
                        attemptNotes.push("Split EPS layout was rejected: " + split.rejected + ".");
                        throw trailing;
                    }
                    payload = split;
                    attemptNotes = ["MathML was read before the EPS BoundingBox; the later MathType wrapper contains metadata only."];
                    attempt = { mode: marker.mode, markerByte: marker.start, bom: marker.bom,
                        payloadBytes: payload.bytes.length, packedEPS: false };
                    attempts[attempts.length - 1] = attempt;
                    text = null;
                    text = mtrHostDecodePayload(payload.bytes, marker.mode, attemptNotes, attempt);
                    text = mtrHostRepairExporterTags(text, attemptNotes, false);
                    xml = mtrHostMathXML(text);
                }
                attempt.code = "EXTRACTED";
                if (!decoded.length || decoded[0].source.xml !== xml) {
                    decoded.push({ source: { ok: true, xml: xml, notes: attemptNotes, reason: "",
                        transport: attempt, attempts: attempts }, nextByte: payload.nextByte, packed: payload.packed });
                }
            } catch (attemptError) {
                attempt.code = attemptError.mtrHostCode || "SOURCE_ERROR";
                attempt.reason = String(attemptError);
                if (!firstFailure) firstFailure = {
                    ok: false, xml: "", notes: attemptNotes, reason: attempt.reason, code: attempt.code,
                    transport: attempt, attempts: attempts, preview: mtrHostSourcePreview(text)
                };
            }
        }
        if (decoded.length === 1) return decoded[0];
        if (decoded.length > 1) {
            var valid = null;
            var invalid = null;
            for (i = 0; i < decoded.length; i++) {
                var failure = mtrHostInvalidSourceXML(decoded[i].source);
                if (!failure) {
                    if (valid) mtrHostError("SOURCE_UTF16_AMBIGUOUS", "Both UTF-16 byte orders yield different valid XML; a BOM or explicit endian declaration is required");
                    valid = decoded[i];
                } else if (!invalid) invalid = failure;
            }
            return valid || { source: invalid };
        }
        return { source: firstFailure };
    }

    function mtrHostGIFColorTableSize(packed) {
        return (packed & 128) ? 3 * (1 << ((packed & 7) + 1)) : 0;
    }

    function mtrHostGIFHasDimensions(bytes, at) {
        return (bytes.charCodeAt(at) | bytes.charCodeAt(at + 1)) !== 0 &&
            (bytes.charCodeAt(at + 2) | bytes.charCodeAt(at + 3)) !== 0;
    }

    function mtrHostGIFSubBlocks(bytes, at, capture) {
        var parts = capture ? [] : null;
        while (at < bytes.length) {
            var size = bytes.charCodeAt(at++);
            if (size === 0) return { nextByte: at, bytes: parts ? parts.join("") : "" };
            if (at + size > bytes.length) break;
            if (parts) parts.push(bytes.substr(at, size));
            at += size;
        }
        mtrHostError("SOURCE_GIF_TRUNCATED", "Incomplete GIF data sub-blocks");
    }

    function mtrHostGIFMathMLBlocks(bytes) {
        var signature = bytes.substr(0, 6);
        if (signature !== "GIF87a" && signature !== "GIF89a") mtrHostError("SOURCE_GIF", "Invalid GIF signature");
        if (bytes.length < 13) mtrHostError("SOURCE_GIF_TRUNCATED", "Incomplete GIF screen descriptor");
        if (!mtrHostGIFHasDimensions(bytes, 6)) mtrHostError("SOURCE_GIF", "Invalid GIF screen dimensions");
        var at = 13 + mtrHostGIFColorTableSize(bytes.charCodeAt(10));
        var hasImage = false;
        var sources = [];
        while (at < bytes.length) {
            var start = at;
            var type = bytes.charCodeAt(at++);
            var capture = false;
            var textGraphic = false;
            if (type === 0x3B) {
                if (!hasImage) mtrHostError("SOURCE_GIF", "GIF contains no image descriptor");
                if (!sources.length) mtrHostError("MATHTYPE_MARKER", "GIF contains no MathType003 MathML application extension");
                return sources;
            }
            if (type === 0x2C) {
                // One MathML formula must describe one graphic.
                if (hasImage) mtrHostError("SOURCE_GIF_MULTIPLE_GRAPHICS", "GIF contains more than one image");
                // Skip the image descriptor, local palette and LZW code size.
                if (at + 9 > bytes.length) mtrHostError("SOURCE_GIF_TRUNCATED", "Incomplete GIF image descriptor");
                if (!mtrHostGIFHasDimensions(bytes, at + 4)) mtrHostError("SOURCE_GIF", "Invalid GIF image dimensions");
                at += 9 + mtrHostGIFColorTableSize(bytes.charCodeAt(at + 8));
                if (at >= bytes.length) mtrHostError("SOURCE_GIF_TRUNCATED", "Incomplete GIF image data header");
                var lzw = bytes.charCodeAt(at++);
                if (lzw < 2 || lzw > 8) mtrHostError("SOURCE_GIF", "Invalid GIF LZW minimum code size");
                if (bytes.charCodeAt(at) === 0) mtrHostError("SOURCE_GIF", "Empty GIF image data");
                hasImage = true;
            } else if (type === 0x21) {
                if (at >= bytes.length) mtrHostError("SOURCE_GIF_TRUNCATED", "Incomplete GIF extension label");
                var label = bytes.charCodeAt(at++);
                if (label === 0xFF) {
                    if (at + 12 > bytes.length) mtrHostError("SOURCE_GIF_TRUNCATED", "Incomplete GIF application header");
                    if (bytes.charCodeAt(at) !== 11) mtrHostError("SOURCE_GIF", "Invalid GIF application header length");
                    capture = bytes.substr(at + 1, 11) === "MathType003";
                    at += 12;
                } else if (label === 0xF9) {
                    if (at + 6 > bytes.length) mtrHostError("SOURCE_GIF_TRUNCATED", "Incomplete GIF graphics control extension");
                    if (bytes.charCodeAt(at) !== 4 || bytes.charCodeAt(at + 5) !== 0) {
                        mtrHostError("SOURCE_GIF", "Invalid GIF graphics control extension");
                    }
                    at += 6;
                    continue;
                } else if (label === 0x01) {
                    if (at + 13 > bytes.length) mtrHostError("SOURCE_GIF_TRUNCATED", "Incomplete GIF plain text header");
                    if (bytes.charCodeAt(at) !== 12) mtrHostError("SOURCE_GIF", "Invalid GIF plain text header length");
                    at += 13;
                    textGraphic = true;
                }
            } else mtrHostError("SOURCE_GIF", "Unexpected GIF block at byte " + start);
            if (capture && sources.length >= 32) mtrHostError("SOURCE_BLOCK_LIMIT", "More than 32 MathType003 blocks in one GIF");
            var block = mtrHostGIFSubBlocks(bytes, at, capture);
            if (textGraphic && block.nextByte !== at + 1) {
                mtrHostError("SOURCE_GIF_MULTIPLE_GRAPHICS", "GIF contains an additional plain text graphic");
            }
            if (capture) sources.push({ markerByte: start, bytes: block.bytes });
            at = block.nextByte;
        }
        mtrHostError("SOURCE_GIF_TRUNCATED", "Missing GIF trailer");
    }

    function mtrHostExtractGIFMathML(bytes, attempts) {
        var blocks = mtrHostGIFMathMLBlocks(bytes);
        var first = null;
        for (var i = 0; i < blocks.length; i++) {
            var block = blocks[i];
            var bom = block.bytes.substr(0, 2);
            var mode = bom === "\xFF\xFE" ? "utf16le" : (bom === "\xFE\xFF" ? "utf16be" : "bytes");
            var transport = { mode: mode, markerByte: block.markerByte, payloadBytes: block.bytes.length,
                bom: mode === "bytes" ? "" : mode };
            var notes = ["MathML read from a GIF MathType003 application extension."];
            var text = null;
            attempts.push(transport);
            try {
                text = mtrHostDecodePayload(block.bytes, mode, notes, transport);
                var xml = mtrHostMathXML(text);
                transport.code = "EXTRACTED";
                var source = { ok: true, xml: xml, notes: notes, reason: "", transport: transport, attempts: attempts };
                if (!first) first = source;
                else if (first.xml !== xml) {
                    var invalid = mtrHostInvalidSourceXML(first) || mtrHostInvalidSourceXML(source);
                    if (invalid) return invalid;
                    mtrHostError("SOURCE_MULTIPLE_MATHML", "Different MathML in GIF application extensions at bytes " +
                        first.transport.markerByte + " and " + block.markerByte);
                } else {
                    transport.code = "DUPLICATE_MATHML";
                    first.notes.push("Identical duplicate MathML block at byte " + block.markerByte + ".");
                }
            } catch (e) {
                transport.code = e.mtrHostCode || "SOURCE_ERROR";
                transport.reason = String(e);
                return { ok: false, xml: "", notes: notes, reason: transport.reason, code: transport.code,
                    transport: transport, attempts: attempts, preview: mtrHostSourcePreview(text) };
            }
        }
        return first;
    }

    function extractMathMLFromBytes(bytes, ext) {
        var notes = [];
        var attempts = [];
        try {
            bytes = mtrHostBytes(bytes);
            ext = String(ext || "").toLowerCase().replace(/^\./, "");
            if (ext === "gif") return mtrHostExtractGIFMathML(bytes, attempts);
            if (ext !== "eps" && ext !== "wmf") mtrHostError("SOURCE_FORMAT", "Only EPS, WMF and GIF sources are supported");
            var positions = [];
            var from = 0;
            var packed = null;
            var first = null;
            var blocks = 0;
            var blockLimit = 32;
            while (true) {
                var candidates = mtrHostFindSourceStart(bytes, ext, from, positions);
                if (packed && (!candidates.length || packed.start < candidates[0].start)) candidates = [packed];
                if (!candidates.length) break;
                if (++blocks > blockLimit) {
                    mtrHostError("SOURCE_BLOCK_LIMIT", "More than " + blockLimit + " MathType transport blocks in one source");
                }
                var hit = mtrHostDecodeSourceCandidates(bytes, ext, candidates, attempts);
                var source = hit.source;
                if (!source.ok) return source;
                if (!first) first = source;
                else if (first.xml !== source.xml) {
                    var invalid = mtrHostInvalidSourceXML(first) || mtrHostInvalidSourceXML(source);
                    if (invalid) return invalid;
                    source.transport.code = "SOURCE_MULTIPLE_MATHML";
                    mtrHostError("SOURCE_MULTIPLE_MATHML", "Different decoded MathML in independent MathType blocks at bytes " +
                        first.transport.markerByte + " and " + source.transport.markerByte);
                } else {
                    source.transport.code = "DUPLICATE_MATHML";
                    first.notes.push("Identical duplicate MathML block at byte " + source.transport.markerByte + ".");
                }
                // Subsequent discovery starts beyond the recognized outer frame, so
                // transport-like strings in CDATA, comments, and PIs stay in XML.
                from = hit.nextByte;
                packed = hit.packed;
            }
            if (first) return first;
            mtrHostError("MATHTYPE_MARKER", "Expected MathType MathML marker was not found in " + ext.toUpperCase());
        } catch (e) {
            return { ok: false, xml: "", notes: notes, reason: String(e),
                code: e.mtrHostCode || "SOURCE_ERROR", attempts: attempts };
        }
    }

    function mtrHostTypeName(obj) {
        try { return obj && obj.constructor ? obj.constructor.name : ""; } catch (e) { return ""; }
    }

    function mtrHostGetTextContainer(obj) {
        if (!obj) return null;
        try { if (obj.hasOwnProperty("baseline")) return obj; } catch (eBaseline) {}
        try { if (obj.texts && obj.texts.length > 0) return obj.texts[0]; } catch (eTexts) {}
        try {
            if (obj.parentStory && obj.insertionPoints && obj.insertionPoints.length >= 0) return obj;
        } catch (eStory) {}
        return null;
    }

    function mtrHostSameRect(a, b) {
        if (!a || !b) return false;
        try {
            if (!a.isValid || !b.isValid || mtrHostTypeName(a) !== "Rectangle" || mtrHostTypeName(b) !== "Rectangle") return false;
            if (a === b) return true;
            if (typeof a.id === "number" && typeof b.id === "number") return a.id === b.id;
            if (a.toSpecifier && b.toSpecifier) return a.toSpecifier() === b.toSpecifier();
        } catch (e) {}
        return false;
    }

    function mtrHostSameCharacter(a, b) {
        if (!a || !b) return false;
        try {
            if (!a.isValid || !b.isValid || mtrHostTypeName(a) !== "Character" || mtrHostTypeName(b) !== "Character") return false;
            if (a === b) return true;
            if (a.toSpecifier && b.toSpecifier) return a.toSpecifier() === b.toSpecifier();
            var sa = a.parentStory;
            var sb = b.parentStory;
            if (sa && sb && sa.isValid && sb.isValid && typeof sa.id === "number" && typeof sb.id === "number") {
                return sa.id === sb.id && a.index === b.index;
            }
        } catch (e) {}
        return false;
    }

    function mtrHostCharacterOwnsRect(ch, rect) {
        try {
            if (!ch || !ch.isValid || mtrHostTypeName(ch) !== "Character") return false;
            if (mtrHostSameCharacter(rect.parent, ch)) return true;
        } catch (eParent) {}
        try {
            var rectangles = ch.rectangles;
            for (var i = 0; rectangles && i < rectangles.length; i++) {
                if (mtrHostSameRect(rectangles[i], rect)) return true;
            }
        } catch (eRectangles) {}
        try {
            var graphics = ch.allGraphics;
            for (var j = 0; graphics && j < graphics.length; j++) {
                if (graphics[j] && graphics[j].isValid && mtrHostSameRect(graphics[j].parent, rect)) return true;
            }
        } catch (eGraphics) {}
        return false;
    }

    function mtrHostPosition(rect) {
        try {
            if (!rect || !rect.isValid || mtrHostTypeName(rect) !== "Rectangle") return { ok: false, reason: "Invalid Rectangle" };
            var parent = rect.parent;
            if (parent && parent.isValid && mtrHostTypeName(parent) === "Character") {
                return { ok: true, character: parent, index: parent.index };
            }
            var ip = rect.storyOffset;
            if (!ip || !ip.isValid || !ip.parentStory || !ip.parentStory.isValid) {
                return { ok: false, reason: "The Rectangle has no verifiable position in text" };
            }
            var story = ip.parentStory;
            var index = ip.index;
            if (typeof index !== "number" || !isFinite(index) || Math.floor(index) !== index) {
                return { ok: false, reason: "Invalid story offset index" };
            }
            var candidates = [index, index - 1];
            var found = null;
            for (var i = 0; i < candidates.length; i++) {
                var at = candidates[i];
                if (at < 0 || at >= story.characters.length) continue;
                var ch = story.characters[at];
                if (mtrHostCharacterOwnsRect(ch, rect)) {
                    if (found && !mtrHostSameCharacter(found.character, ch)) {
                        return { ok: false, reason: "Ambiguous anchor: more than one character owns the Rectangle" };
                    }
                    found = { ok: true, character: ch, index: ch.index };
                }
            }
            return found || { ok: false, reason: "No candidate character contains this Rectangle" };
        } catch (e) {
            return { ok: false, reason: "Cannot verify anchor: " + String(e) };
        }
    }

    function mtrHostCanonicalPath(path) {
        return File(path).fsName;
    }

    function mtrHostScanStats() {
        return { graphics: 0, nameMatches: 0, missingFiles: 0, unverifiedAnchors: 0, duplicates: 0,
            invalidGraphics: 0, otherParents: 0, noLinks: 0, nonmatches: 0, errors: 0, failed: false };
    }

    function mtrHostStoryId(character) {
        try {
            var story = character.parentStory;
            if (story && story.isValid) return story.id;
        } catch (e) {}
        return null;
    }

    function mtrHostCollect(textObj, stats, progress) {
        var result = [];
        var graphics;
        var seen = {};
        stats = stats || mtrHostScanStats();
        try {
            graphics = textObj.allGraphics;
            stats.graphics = graphics ? graphics.length : 0;
        } catch (eGraphics) {
            stats.errors++;
            stats.failed = true;
            mtrHostLog("Collection error: Cannot read selection.allGraphics: " + mtrHostLogValue(eGraphics), "collection");
            return result;
        }
        mtrHostUpdateProgress(progress, "scan", 0, stats.graphics);
        for (var i = 0; i < stats.graphics; i++) {
            if (i) mtrHostUpdateProgress(progress, "scan", i, stats.graphics);
            var path = "";
            try {
                var graphic = graphics[i];
                if (!graphic || !graphic.isValid) { stats.invalidGraphics++; continue; }
                var rect = graphic.parent;
                if (!rect || !rect.isValid || mtrHostTypeName(rect) !== "Rectangle") { stats.otherParents++; continue; }
                var link = graphic.itemLink;
                if (!link || !link.isValid) { stats.noLinks++; continue; }
                path = link.filePath;
                var file = File(path);
                var match = /^Eqn(\d+)\.(eps|wmf|gif)$/i.exec(file.name);
                if (!match) { stats.nonmatches++; continue; }
                stats.nameMatches++;
                path = file.fsName;
                if (!file.exists) {
                    stats.missingFiles++;
                    mtrHostLog("Collection skip: " + mtrHostLogValue(path) + ": Source file does not exist [SOURCE_MISSING, graphic_index=" +
                        (i + 1) + "]", path);
                    continue;
                }
                var position = mtrHostPosition(rect);
                if (!position.ok) {
                    stats.unverifiedAnchors++;
                    mtrHostLog("Collection skip: " + mtrHostLogValue(path) + ": " + mtrHostLogValue(position.reason) + " [ANCHOR_UNVERIFIED, graphic_index=" +
                        (i + 1) + "]", path);
                    continue;
                }
                var rectId = rect.id;
                var key = typeof rectId === "number" ? "$" + rectId : "$" + rect.toSpecifier();
                if (seen[key]) { stats.duplicates++; continue; }
                var linkId = link.id;
                result.push({
                    graphic: graphic,
                    rectangle: rect,
                    file: file,
                    path: path,
                    equation: match[1],
                    ext: match[2].toLowerCase(),
                    graphicIndex: i + 1,
                    rectId: rectId,
                    linkId: linkId,
                    storyId: mtrHostStoryId(position.character),
                    textIndex: position.index
                });
                seen[key] = true;
            } catch (eItem) {
                stats.errors++;
                mtrHostLog("Collection error: graphic_index=" + (i + 1) + (path ? ", file=" + mtrHostLogValue(path) : "") +
                    ": " + mtrHostLogValue(eItem), path || "collection");
            }
        }
        mtrHostUpdateProgress(progress, "scan", stats.graphics, stats.graphics);
        return result;
    }

    function mtrHostReadBytes(file) {
        var opened = false;
        try {
            file.encoding = "BINARY";
            if (!file.open("r")) mtrHostError("SOURCE_OPEN", file.error || "Cannot read source file");
            opened = true;
            // File.open can detect an encoding and advance past a BOM.
            file.encoding = "BINARY";
            if (file.tell() !== 0 && !file.seek(0, 0)) mtrHostError("SOURCE_SEEK", file.error || "Cannot seek to the first source byte");
            var bytes = file.read();
            if (file.error) mtrHostError("SOURCE_READ", file.error);
            if (file.close() === false) mtrHostError("SOURCE_CLOSE", file.error || "Cannot close source file");
            opened = false;
            return bytes;
        } finally {
            if (opened) { try { file.close(); } catch (eClose) {} }
        }
    }

    function mtrHostFaceProfile(name, cache) {
        if (!cache.profiles) cache.profiles = {};
        var key = "$" + name;
        if (Object.prototype.hasOwnProperty.call(cache.profiles, key)) return cache.profiles[key];
        var style = String(name).replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
        style = style.replace(/[_\u2010-\u2015-]/g, " ").replace(/^\s+|\s+$/g, "").replace(/\s+/g, " ");
        style = style.replace(/\b(extra|ultra|semi|super) (condensed|compressed|narrow|extended|expanded|wide)\b/g, "$1$2");
        style = style.replace(/\b(extra|ultra|semi|demi) (bold|black|light|thin)\b/g, "$1$2");
        var width = /\b(?:(?:extra|ultra|semi|super))?(?:condensed|compressed|narrow|extended|expanded|wide)\b/.test(style);
        // A numbered face with a spelled-out width has the same variant as that named width.
        if (width) style = style.replace(/^[1-9][0-9] /, "");
        else style = style.replace(/^[1-9][56] (?=(?:regular|roman|italic|oblique|bold|light|thin|black|medium)\b)/, "numbered ");
        var boldName = /^(?:(?:demi|semi|extra|ultra)?(?:bold|black|heavy)|demi|fett|gras|negrita?|grassetto?|neretto|\u043f\u043e\u043b\u0443\u0436\u0438\u0440[\u0430-\u044f]*|\u0436\u0438\u0440\u043d[\u0430-\u044f]*)$/;
        var italicName = /^(?:italics?|oblique|slanted|inclined|kursiv|cursiv[ao]?|corsiv[ao]?|\u043a\u0443\u0440\u0441\u0438\u0432[\u0430-\u044f]*|\u043d\u0430\u043a\u043b\u043e\u043d[\u0430-\u044f]*)$/;
        var uprightName = /^(?:regular|roman|normal|book|text|medium|(?:(?:extra|ultra|semi)?(?:light|thin))|plain|standard|direct|\u043e\u0431\u044b\u0447\u043d[\u0430-\u044f]*|\u043f\u0440\u044f\u043c[\u0430-\u044f]*)$/;
        var regularName = /^(?:regular|roman|normal|plain|standard|direct|\u043e\u0431\u044b\u0447\u043d[\u0430-\u044f]*|\u043f\u0440\u044f\u043c[\u0430-\u044f]*)$/;
        var otherWeight = /^(?:book|medium|(?:(?:extra|ultra|semi)?(?:light|thin)))$/;
        var bold = false, italic = false, upright = width, variant = [];
        var regular = width && style.indexOf(" ") < 0, nonregularWeight = false;
        var words = style.split(" ");
        for (var i = 0; i < words.length; i++) {
            var word = words[i];
            if (!word) continue;
            if (boldName.test(word)) bold = true;
            else if (italicName.test(word)) italic = true;
            else if (uprightName.test(word)) {
                upright = true;
                if (regularName.test(word)) regular = true;
                if (otherWeight.test(word)) nonregularWeight = true;
                if (word === "text") variant.push(word);
            }
            else variant.push(word);
        }
        // Keep unknown qualifiers in the comparison: they may distinguish width or optical size.
        var profile = { kind: bold || italic || upright ? (bold ? 2 : 0) + (italic ? 1 : 0) : -1,
            variant: variant.join(" "), regular: regular && !nonregularWeight && !bold && !italic };
        cache.profiles[key] = profile;
        return profile;
    }

    function mtrHostFaceRank(candidate, kind) {
        var style = candidate.toLowerCase();
        var score = 0;
        if (kind & 2) {
            if (/bold/.test(style) && !/(?:demi|semi|extra|ultra)[ -]?bold/.test(style)) score += 30;
            else if (/demi|semibold|semi[ -]bold/.test(style)) score += 20;
            else if (/bold/.test(style)) score += 15;
        } else {
            if (/^(?:regular|roman)$/.test(style)) score += 35;
            else if (/regular|roman/.test(style)) score += 30;
            else if (/normal|plain|standard|book|text/.test(style)) score += 20;
            else if (/medium/.test(style)) score += 10;
        }
        if (kind & 1) {
            if (/italic/.test(style)) score += 5;
            else if (/oblique/.test(style)) score += 3;
        }
        return score;
    }

    function mtrHostInstalledFace(font) {
        if (!font || font.isValid === false || typeof font !== "object") return null;
        if (typeof FontStatus !== "undefined" && typeof font.status !== "undefined" &&
                font.status != FontStatus.INSTALLED) return null;
        var family = font.fontFamily, style = font.fontStyleName;
        if (typeof family !== "string" || !family || typeof style !== "string" || !style) return null;
        return { family: family, style: style, font: font };
    }

    function mtrHostFontAxes(face, cache) {
        if (!cache.fontAxes) cache.fontAxes = {};
        var key = "$" + face.family + "\t" + face.style;
        if (Object.prototype.hasOwnProperty.call(cache.fontAxes, key)) return cache.fontAxes[key];
        var axes = { width: -1, other: [] }, count = 0;
        // Static fonts in some versions of InDesign throw on numDesignAxes.
        try { count = face.font.numDesignAxes; } catch (eStaticFont) {}
        if (count > 0) {
            var names = face.font.designAxesName;
            if (count === 1 && typeof names === "string") names = [names];
            if (!names || typeof names === "string" || names.length !== count) {
                mtrHostError("FORMAT_FONT_UNAVAILABLE", "Cannot identify the design axes of the working font");
            }
            for (var i = 0; i < count; i++) {
                var name = String(names[i]).replace(/^\s+|\s+$/g, "").toLowerCase();
                if (name === "width" || name === "wdth") axes.width = i;
                // Localized and custom labels, including width, must retain their coordinates.
                else if (!/^(?:weight|wght|slant|slnt|italic|ital)$/.test(name)) {
                    axes.other.push({ name: name, index: i });
                }
            }
        }
        cache.fontAxes[key] = axes;
        return axes;
    }

    function mtrHostAxisValue(values, index) {
        var value;
        if (typeof values === "number") value = index === 0 ? values : null;
        else if (values) value = values[index];
        if (typeof value !== "number" || !isFinite(value)) {
            mtrHostError("FORMAT_FONT_UNAVAILABLE", "Cannot verify the design axes of the working font");
        }
        return value;
    }

    function mtrHostVariableWidth(face, character, cache) {
        if (!face.font) return null;
        var index = mtrHostFontAxes(face, cache).width;
        if (index < 0) return null;
        var values = character ? character.designAxes : face.font.designAxesValues;
        return mtrHostAxisValue(values, index);
    }

    function mtrHostOtherAxisValues(face, character, cache) {
        if (!face.font) return "";
        var axes = mtrHostFontAxes(face, cache).other;
        if (!axes.length) return "";
        var values = character ? character.designAxes : face.font.designAxesValues;
        var coordinates = [], seen = {};
        for (var i = 0; i < axes.length; i++) {
            var axis = axes[i], key = "$" + axis.name;
            if (!axis.name || Object.prototype.hasOwnProperty.call(seen, key)) {
                mtrHostError("FORMAT_FONT_UNAVAILABLE", "Cannot distinguish the design axes of the working font");
            }
            seen[key] = true;
            coordinates.push(encodeURIComponent(axis.name) + "=" + mtrHostAxisValue(values, axis.index));
        }
        // The same axes can be listed in a different order in the companion face.
        return coordinates.sort().join("&");
    }

    function mtrHostCharacterFace(character) {
        var font = character.appliedFont;
        if (typeof font !== "string") return mtrHostInstalledFace(font);
        var tab = font.indexOf("\t");
        var family = tab >= 0 ? font.substring(0, tab) : font;
        var style = tab >= 0 ? font.substring(tab + 1) : character.fontStyle;
        if (!family || typeof style !== "string" || !style) return null;
        return { family: family, style: style, font: null };
    }

    function mtrHostFontCatalog() {
        var collection = app.fonts, fonts = collection;
        try { fonts = collection.everyItem().getElements(); } catch (eCollection) {}
        var families = {};
        for (var i = 0; i < fonts.length; i++) {
            try {
                var face = mtrHostInstalledFace(fonts[i]);
                if (!face) continue;
                var key = "$" + face.family.toLowerCase();
                if (!families[key]) families[key] = [];
                families[key].push(face);
            } catch (eFont) {}
        }
        return families;
    }

    function mtrHostRequestedFace(current, bold, italic, cache, greekRegular, character) {
        var kind = (bold ? 2 : 0) + (italic ? 1 : 0);
        var labels = ["regular", "italic", "bold", "bold italic"];
        var familyKey = "$" + current.family.toLowerCase();
        var profile = current.profile, width = current.width;
        if (current.font && profile.kind === kind && (!greekRegular || profile.regular)) return current.style;
        if (profile.kind >= 0) {
            if (!cache.families) cache.families = mtrHostFontCatalog();
            if (!cache.styles) cache.styles = {};
            current.otherAxes = mtrHostOtherAxisValues(current, character, cache);
            var key = familyKey + "\t" + current.style.toLowerCase() + "\t" + kind + "\t" + width + "\t" + current.otherAxes +
                (greekRegular ? "\tgreek" : "");
            if (!Object.prototype.hasOwnProperty.call(cache.styles, key)) {
                var faces = cache.families[familyKey] || [];
                var bestStyle = null, bestRank = -1;
                for (var i = 0; i < faces.length; i++) {
                    var face = faces[i];
                    var candidate = mtrHostFaceProfile(face.style, cache);
                    if (candidate.kind !== kind || candidate.variant !== profile.variant ||
                            (greekRegular && !candidate.regular)) continue;
                    if (!current.font && face.style === current.style) return face.style;
                    try {
                        if (mtrHostVariableWidth(face, null, cache) !== width ||
                                mtrHostOtherAxisValues(face, null, cache) !== current.otherAxes) continue;
                    } catch (eCandidateAxes) {
                        // An unverifiable candidate must not hide another usable face.
                        continue;
                    }
                    var rank = mtrHostFaceRank(face.style, kind);
                    if (rank > bestRank) {
                        bestStyle = face.style;
                        bestRank = rank;
                    }
                }
                cache.styles[key] = bestStyle;
            }
            if (cache.styles[key]) return cache.styles[key];
        }
        var requested = greekRegular ? "Regular face for Greek text" : labels[kind] + " face";
        mtrHostError("FORMAT_FONT_UNAVAILABLE", "No installed " + requested + " preserving the width of " +
            current.style + " in text font family " + current.family);
    }

    function mtrHostFormatFont(character, cache) {
        var face = mtrHostCharacterFace(character);
        if (!face) mtrHostError("FORMAT_FONT_UNAVAILABLE", "Cannot identify the working font face");
        // If appliedFont is a string, resolve its metadata without changing the applied font.
        if (!face.font) {
            try {
                var installed = mtrHostInstalledFace(app.fonts.itemByName(face.family + "\t" + face.style));
                if (installed) face = installed;
            } catch (eFont) {}
        }
        face.profile = mtrHostFaceProfile(face.style, cache);
        face.width = mtrHostVariableWidth(face, character, cache);
        face.scale = character.horizontalScale;
        return face;
    }

    function mtrHostLinkStatus(link) {
        var status;
        try {
            var value = link.status;
            // ExtendScript returns an Enumerator whose numeric value is the DOM constant.
            if (typeof value === "number" || (value && typeof value === "object")) status = Number(value);
        } catch (error) {
            return { ok: false, code: "LINK_STATUS_UNVERIFIED", reason: "Cannot read the link status: " + String(error) };
        }
        // LinkStatus constants from the InDesign scripting DOM.
        switch (status) {
            case 1852797549: // NORMAL
                return { ok: true };
            case 1819242340: // LINK_OUT_OF_DATE
                return { ok: false, code: "LINK_OUT_OF_DATE", reason: "The source file is newer than the placed formula" };
            case 1819109747: // LINK_MISSING
                return { ok: false, code: "LINK_MISSING", reason: "The source file is missing from the link location" };
            case 1282237028: // LINK_EMBEDDED
                return { ok: false, code: "LINK_EMBEDDED", reason: "Cannot verify an external source file for an embedded formula" };
            case 1818848865: // LINK_INACCESSIBLE
                return { ok: false, code: "LINK_INACCESSIBLE", reason: "The source link is inaccessible" };
        }
        return { ok: false, code: "LINK_STATUS_UNVERIFIED", reason: "Unknown or unavailable link status" };
    }

    function mtrHostCheckedLink(info) {
        var changed = { ok: false, code: "LINK_CHANGED", reason: "The placed formula no longer references the verified source link" };
        try {
            var link = info.graphic && info.graphic.isValid && info.graphic.itemLink;
            if (!link || !link.isValid || typeof info.linkId !== "number" || link.id !== info.linkId) return changed;
            var status = mtrHostLinkStatus(link);
            if (!status.ok) return status;
            if (mtrHostCanonicalPath(link.filePath) !== info.path) return changed;
            return status;
        } catch (error) {
            return { ok: false, code: "LINK_CHANGED", reason: "Cannot verify the source link: " + String(error) };
        }
    }

    function mtrHostMutationTarget(info) {
        if (!info.graphic || !info.graphic.isValid || !mtrHostRectMatches(info.rectangle, info) ||
                !mtrHostSameRect(info.graphic.parent, info.rectangle)) {
            return { ok: false, code: "OBJECT_CHANGED", reason: "The graphic or its Rectangle changed before editing" };
        }
        var link = mtrHostCheckedLink(info);
        if (!link.ok) return link;
        var position = mtrHostPosition(info.rectangle);
        if (!position.ok || !mtrHostCharacterOwnsRect(position.character, info.rectangle) ||
                (info.storyId !== null && typeof info.storyId !== "undefined" &&
                mtrHostStoryId(position.character) !== info.storyId)) {
            return { ok: false, code: "ANCHOR_CHANGED", reason: position.reason || "The current anchor cannot be verified" };
        }
        return position;
    }

    function mtrHostInsertionScope(anchor, rect) {
        var point = anchor.insertionPoints.lastItem();
        if (!point || !point.isValid) mtrHostError("INSERTION_POINT", "No insertion point after this formula");
        var candidates = [anchor.parent, point.parent, anchor.parentStory];
        for (var i = 0; i < candidates.length; i++) {
            try {
                var container = candidates[i];
                var type = mtrHostTypeName(container);
                if (!container || !container.isValid ||
                        !/^(Story|XmlStory|Cell|Footnote|Endnote|Note|StoryCell)$/.test(type)) continue;
                var characters = container.characters;
                var first = container.insertionPoints.firstItem();
                var offsets = [point.index - first.index - 1, anchor.index, point.index - 1];
                for (var j = 0; j < offsets.length; j++) {
                    var index = offsets[j];
                    if (typeof index !== "number" || !isFinite(index) || Math.floor(index) !== index ||
                            index < 0 || index >= characters.length) continue;
                    if (mtrHostCharacterOwnsRect(characters.item(index), rect)) {
                        return { point: point, characters: characters, start: index + 1, before: characters.length };
                    }
                }
            } catch (eScope) {}
        }
        mtrHostError("INSERTION_SCOPE", "Cannot verify the local text range after the linked formula");
    }

    function mtrHostRange(characters, start, count) {
        return count === 1 ? characters.item(start) : characters.itemByRange(start, start + count - 1);
    }

    function mtrHostRangeText(characters, start, count) {
        if (!count) return "";
        try {
            var value = mtrHostRange(characters, start, count).contents;
            if (typeof value === "string") return value;
            if (Object.prototype.toString.call(value) === "[object Array]") {
                var whole = true;
                for (var i = 0; i < value.length; i++) {
                    if (typeof value[i] !== "string") { whole = false; break; }
                }
                if (whole) return value.join("");
            }
        } catch (eRange) {}
        // A host may reject range reads while the same Characters remain accessible.
        var parts = [];
        for (var j = 0; j < count; j++) {
            var contents = characters.item(start + j).contents;
            if (typeof contents !== "string") mtrHostError("INSERTION_VERIFY", "The range contains a non-text character");
            parts.push(contents);
        }
        return parts.join("");
    }

    function mtrHostApplyPositions(characters, ranges, fontCache) {
        var counts = { up: 0, down: 0 };
        var i, j, range;
        for (i = 0; i < ranges.length; i++) {
            range = ranges[i];
            var position = Position.NORMAL;
            if (range.level > 0) {
                position = Position.SUPERSCRIPT;
                counts.up += range.length;
            } else if (range.level < 0) {
                position = Position.SUBSCRIPT;
                counts.down += range.length;
            }
            range.positionCode = Number(position);
            for (j = 0; j < range.length; j++) {
                characters.item(range.from + j).position = position;
            }
        }
        for (i = 0; i < ranges.length; i++) {
            range = ranges[i];
            for (j = 0; j < range.length; j++) {
                var index = range.from + j;
                var character = characters.item(index);
                var actualPosition = Number(character.position);
                if (actualPosition !== range.positionCode) {
                    mtrHostError("INDEX_POSITION", "Unexpected native position at character " + index +
                        " (index level " + range.level + "): expected " + range.positionCode + ", got " + actualPosition);
                }
                var actualFont = mtrHostFormatFont(character, fontCache);
                if (character.fontStyle !== range.fontStyle || actualFont.style !== range.fontStyle ||
                        actualFont.family.toLowerCase() !== range.family || actualFont.width !== range.width ||
                        actualFont.scale !== range.scale || (range.changeFace &&
                        mtrHostOtherAxisValues(actualFont, character, fontCache) !== range.otherAxes)) {
                    mtrHostError("FORMAT_VERIFY", "InDesign did not apply " + range.fontStyle +
                        " with the working font and width at character " + index);
                }
            }
        }
        return counts;
    }

    function mtrHostApplyFormat(scope, payload, count, plan, prefix, fontCache) {
        var characters = scope.characters, start = scope.start;
        var consumed = 0, units = 0;
        var offset = prefix;
        var ranges = [], workingFont = null;
        for (var i = 0; i < plan.length; i++) {
            var span = plan[i], lengthInText = span.length;
            // Independent indices stay distinct in the plan. InDesign may store
            // adjacent code points in one Character, so equal native formatting
            // can use a common range without trying to split that Character.
            while (count !== payload.length && span.level !== 0 && i + 1 < plan.length) {
                var next = plan[i + 1];
                if (next.level !== span.level || next.bold !== span.bold || next.italic !== span.italic ||
                        !!next.greekRegular !== !!span.greekRegular) break;
                lengthInText += next.length;
                i++;
            }
            var limits = [offset, offset + lengthInText];
            var boundaries = [];
            for (var j = 0; j < limits.length; j++) {
                if (count === payload.length) {
                    boundaries.push(limits[j]);
                    continue;
                }
                // A DOM Character can contain a surrogate pair or a combined sequence.
                while (units < limits[j] && consumed < count) {
                    var value = characters.item(start + consumed).contents;
                    if (typeof value !== "string" || value.length === 0) break;
                    units += value.length;
                    consumed++;
                }
                if (units !== limits[j]) mtrHostError("FORMAT_RANGE", "A format boundary splits an InDesign Character");
                boundaries.push(consumed);
            }
            var from = start + boundaries[0], length = boundaries[1] - boundaries[0];
            var current = mtrHostFormatFont(characters.item(from), fontCache);
            if (!workingFont) workingFont = current;
            var family = workingFont.family.toLowerCase();
            var segment = null;
            for (var k = 0; k < length; k++) {
                var character = characters.item(from + k);
                var neighbor = k === 0 ? current : mtrHostFormatFont(character, fontCache);
                if (neighbor.family.toLowerCase() !== family || neighbor.profile.variant !== workingFont.profile.variant ||
                        neighbor.width !== workingFont.width || neighbor.scale !== workingFont.scale) {
                    mtrHostError("FORMAT_FONT_UNAVAILABLE", "The inserted range has mixed working font families or widths");
                }
                var styleName = mtrHostRequestedFace(neighbor, span.bold, span.italic, fontCache,
                    span.greekRegular, character);
                var changeFace = neighbor.style !== styleName;
                var otherAxes = changeFace ? neighbor.otherAxes : null;
                if (segment && segment.fontStyle === styleName && segment.changeFace === changeFace &&
                        segment.otherAxes === otherAxes) {
                    segment.length++;
                } else {
                    segment = { from: from + k, length: 1, level: span.level, fontStyle: styleName, family: family,
                        width: workingFont.width, scale: workingFont.scale, changeFace: changeFace, otherAxes: otherAxes };
                    ranges.push(segment);
                }
            }
            offset = limits[1];
        }
        for (var r = 0; r < ranges.length; r++) {
            var selected = ranges[r];
            if (selected.changeFace) mtrHostRange(characters, selected.from, selected.length).fontStyle = selected.fontStyle;
        }
        return mtrHostApplyPositions(characters, ranges, fontCache);
    }

    function mtrHostScopeAnchor(scope, rect) {
        var anchor = scope.characters.item(scope.start - 1);
        return mtrHostCharacterOwnsRect(anchor, rect) ? anchor : null;
    }

    function mtrHostTextAfter(character, text, color, document, channels) {
        if (!character || !character.isValid) mtrHostError("INSERTION_POINT", "Cannot locate the preceding character");
        var point = character.insertionPoints.lastItem();
        if (!point || !point.isValid) mtrHostError("INSERTION_POINT", "No insertion point after this character");
        if (color) {
            point.fillColor = color;
            point.fillTint = 100;
            if (!mtrHostErrorColorMatches(point, color, document, channels)) {
                mtrHostError("ERROR_COLOR_VERIFY", "Cannot verify the error color before a fallback insertion");
            }
        }
        point.contents = text;
    }

    function mtrHostVerifyText(characters, start, count, expected, code) {
        var actual = count > 0 ? mtrHostRangeText(characters, start, count) : "";
        if (count > 0 && actual === expected) return;
        var offset = 0;
        while (offset < actual.length && offset < expected.length &&
                actual.charAt(offset) === expected.charAt(offset)) offset++;
        var want = offset < expected.length ? "0x" + expected.charCodeAt(offset).toString(16).toUpperCase() : "end";
        var got = offset < actual.length ? "0x" + actual.charCodeAt(offset).toString(16).toUpperCase() : "end";
        mtrHostError(code, "The text in InDesign differs from the expected output (" + count +
            " InDesign characters, expected " + expected.length + " UTF-16 units), offset " + offset +
            ": expected " + want + ", got " + got + "; actual: " + mtrHostSourcePreview(actual));
    }

    function mtrHostProcessCMYK(color, channels) {
        if (!color || !color.isValid || Number(color.model) !== Number(ColorModel.PROCESS) ||
                Number(color.space) !== Number(ColorSpace.CMYK)) return false;
        var actual = color.colorValue;
        if (!actual || actual.length !== channels.length) return false;
        for (var i = 0; i < channels.length; i++) {
            if (!(Math.abs(actual[i] - channels[i]) < 0.005)) return false;
        }
        return true;
    }

    function mtrHostErrorSwatch(document, channels) {
        var base = "MT-Replacer CMYK " + channels.join("-");
        var limit = document.swatches.length + 1;
        for (var i = 0; i < limit; i++) {
            var name = i === 0 ? base : base + " (" + (i + 1) + ")";
            var color;
            if (!document.swatches.itemByName(name).isValid) {
                color = document.colors.add({
                    name: name, model: ColorModel.PROCESS, space: ColorSpace.CMYK,
                    colorValue: channels
                });
                if (!mtrHostProcessCMYK(color, channels)) {
                    mtrHostError("ERROR_COLOR_SWATCH", "InDesign did not create the requested process CMYK swatch");
                }
                return color;
            }
            color = document.colors.itemByName(name);
            if (mtrHostProcessCMYK(color, channels)) return color;
        }
        mtrHostError("ERROR_COLOR_SWATCH", "Cannot allocate the CMYK error swatch");
    }

    function mtrHostErrorColorMatches(target, color, document, channels) {
        var applied = target.fillColor;
        if (Number(target.fillTint) !== 100) return false;
        if (typeof applied === "string") applied = document.colors.itemByName(applied);
        if (!applied || applied.isValid === false) return false;
        var same = typeof applied.id === "number" && typeof color.id === "number" ? applied.id === color.id :
            applied === color || (typeof applied.name === "string" && applied.name === color.name);
        return same && mtrHostProcessCMYK(applied, channels);
    }

    function mtrHostCheckColorRange(scope, rect, count, actual) {
        if (!mtrHostScopeAnchor(scope, rect) || scope.characters.length - scope.before !== count ||
                mtrHostRangeText(scope.characters, scope.start, count) !== actual) {
            mtrHostError("ERROR_COLOR_RANGE", "Cannot verify the range to mark with the error color");
        }
    }

    function mtrHostColorErrorText(scope, rect, count, prefix, actual, color, document, channels) {
        if (actual.indexOf("\uFFFC") !== -1) {
            mtrHostError("ERROR_COLOR_RANGE", "The staged text includes an object marker");
        }
        mtrHostCheckColorRange(scope, rect, count, actual);
        var first = scope.start + prefix;
        var end = scope.start + count;
        try {
            var range = mtrHostRange(scope.characters, first, end - first);
            range.fillColor = color;
            range.fillTint = 100;
        } catch (eRange) {}
        mtrHostCheckColorRange(scope, rect, count, actual);
        var unverified = 0, firstError = "";
        for (var i = first; i < end; i++) {
            try {
                var character = scope.characters.item(i);
                try {
                    if (mtrHostErrorColorMatches(character, color, document, channels)) continue;
                } catch (eInitialRead) {}
                // Some host text ranges accept the setter without changing every Character.
                character.fillColor = color;
                character.fillTint = 100;
                if (mtrHostErrorColorMatches(character, color, document, channels)) continue;
            } catch (error) {
                if (!firstError) firstError = String(error);
            }
            unverified++;
        }
        mtrHostCheckColorRange(scope, rect, count, actual);
        if (unverified) {
            mtrHostError("ERROR_COLOR_VERIFY", "Cannot confirm the error color on " + unverified +
                " of " + (end - first) + " inserted characters" + (firstError ? ": " + firstError : ""));
        }
    }

    function mtrHostKeptPrefix(stage, actual, text) {
        if (actual === "") return 0;
        if (stage === "unwritten") return -1;
        if (stage === "absent") return 0;
        if (stage === "present") return actual.charAt(0) === " " ? 1 : -1;
        var payload = " " + text;
        if (actual === payload) return 1;
        if (actual === text) return 0;
        if (stage === "removing") return -1;
        if (actual.charAt(0) !== " ") return 0;
        var beginsPayload = payload.indexOf(actual) === 0;
        var beginsText = text.indexOf(actual) === 0;
        // A partial write may make the service space indistinguishable from source spaces.
        if (beginsPayload !== beginsText) return beginsPayload ? 1 : 0;
        // A mismatch later in the body does not invalidate a proven leading boundary.
        var opening = /^ *[^ ]/.exec(text);
        if (opening) {
            if (actual.indexOf(" " + opening[0]) === 0) return 1;
            if (actual.indexOf(opening[0]) === 0) return 0;
        }
        return -1;
    }

    function mtrHostKeepOutput(scope, info, original, text, document, channels, color, separatorStage) {
        var rect = info.rectangle;
        var kept = { original: false, output: false, review: false, notes: [] };
        try {
            var anchor = scope ? mtrHostScopeAnchor(scope, rect) : original;
            if (!mtrHostCharacterOwnsRect(anchor, rect)) {
                mtrHostError("ERROR_COLOR_RANGE", "Cannot identify the original anchor and bound the inserted text");
            }
            kept.original = true;
            if (!scope) {
                // The first scope check happened before any write.
                scope = mtrHostInsertionScope(anchor, rect);
            }
            var characters = scope.characters;
            var count = characters.length - scope.before;
            if (count < 0) mtrHostError("ERROR_COLOR_RANGE", "The insertion range has shrunk below its original size");
            var actual = mtrHostRangeText(characters, scope.start, count);
            kept.actual = actual;
            if (actual.indexOf("\uFFFC") !== -1) {
                mtrHostError("ERROR_COLOR_RANGE", "The staged text includes an object marker");
            }
            var prefix = mtrHostKeptPrefix(separatorStage, actual, text);
            if (prefix >= 0) kept.output = count > prefix;
            if (prefix < 0 || (prefix && characters.item(scope.start).contents !== " ")) {
                mtrHostError("ERROR_COLOR_RANGE", "Cannot distinguish the staging separator from source text");
            }
            var retry = !kept.output;
            if (retry) {
                var link = mtrHostCheckedLink(info);
                if (!link.ok) {
                    kept.notes.push("Fallback insertion skipped: " + link.code + ": " + link.reason);
                    return kept;
                }
                color = color || mtrHostErrorSwatch(document, channels);
            }
            if (!prefix) {
                mtrHostCheckColorRange(scope, rect, count, actual);
                try { mtrHostTextAfter(mtrHostScopeAnchor(scope, rect), " "); }
                catch (eSpace) { kept.notes.push("Fallback separator: " + String(eSpace)); }
                var newCount = characters.length - scope.before;
                kept.original = !!mtrHostScopeAnchor(scope, rect);
                if (!kept.original || newCount < 0) {
                    mtrHostError("ERROR_COLOR_RANGE", "The insertion range changed while restoring the separator");
                }
                var newText = mtrHostRangeText(characters, scope.start, newCount);
                kept.actual = newText;
                if (newText === " " + actual && characters.item(scope.start).contents === " ") {
                    prefix = 1;
                } else if (newCount === count && newText === actual) {
                    kept.review = true;
                    kept.notes.push("InDesign did not restore the staging separator");
                    if (retry) mtrHostError("ERROR_COLOR_RANGE", "No separate staging space for the fallback insertion");
                } else {
                    mtrHostError("ERROR_COLOR_RANGE", "Cannot verify the restored separator and kept text");
                }
                count = newCount;
                actual = newText;
            }
            if (retry) {
                mtrHostCheckColorRange(scope, rect, 1, " ");
                try {
                    mtrHostTextAfter(characters.item(scope.start), text, color, document, channels);
                    kept.notes.push("Retried the insertion with a verified error color at the insertion point");
                } catch (eRetry) {
                    kept.notes.push("Fallback insertion: " + String(eRetry));
                    kept.colorFailure = "Fallback text or its error color could not be verified: " + String(eRetry);
                    kept.review = true;
                }
                count = characters.length - scope.before;
                kept.original = !!mtrHostScopeAnchor(scope, rect);
                if (!kept.original || count < 1 || characters.item(scope.start).contents !== " ") {
                    mtrHostError("ERROR_COLOR_RANGE", "The previously verified separator changed during the fallback insertion");
                }
                actual = mtrHostRangeText(characters, scope.start, count);
                kept.actual = actual;
                kept.output = count > prefix;
            }
            if (kept.output) {
                color = color || mtrHostErrorSwatch(document, channels);
                mtrHostColorErrorText(scope, rect, count, prefix, actual, color, document, channels);
                kept.color = channels.join(",");
                kept.colorFailure = "";
            }
        } catch (eKeep) {
            kept.review = true;
            kept.colorFailure = String(eKeep);
            kept.notes.push("Fallback: " + String(eKeep));
        }
        return kept;
    }

    function mtrHostOriginalLookups(info, document) {
        var lookups = [];
        if (!document || typeof info.rectId !== "number") return lookups;
        var collections = ["rectangles", "pageItems"];
        for (var i = 0; i < collections.length; i++) {
            try {
                var collection = document[collections[i]];
                if (mtrHostRectMatches(collection.itemByID(info.rectId), info)) lookups.push(collection);
            } catch (eLookup) {}
        }
        return lookups;
    }

    function mtrHostOriginalState(info, lookups, nativeError) {
        var invalid = false;
        try {
            var valid = info.rectangle.isValid;
            if (valid === true && mtrHostRectMatches(info.rectangle, info)) return "present";
            invalid = valid === false;
        } catch (eOriginal) {}
        var absent = false;
        for (var i = 0; i < lookups.length; i++) {
            try {
                var fresh = lookups[i].itemByID(info.rectId);
                if (mtrHostRectMatches(fresh, info)) return "present";
                if (fresh && fresh.isValid === false) absent = true;
            } catch (eLookup) {}
        }
        // A stale specifier alone cannot prove deletion if the native operation threw.
        return absent || (invalid && !nativeError) ? "removed" : "unverified";
    }

    function mtrHostMarkUnknown(converted) {
        var original = converted.text;
        var unknown = /\uFFFD/g;
        var matches = original.match(unknown);
        if (!matches) return 0;
        // Use a visible ASCII marker because InDesign can discard U+FFFD on insertion.
        var marker = "[?]";
        var offset = 0;
        var plan = converted.plan;
        for (var i = 0; plan && i < plan.length; i++) {
            var span = plan[i];
            var end = offset + span.length;
            var unknownInSpan = original.substring(offset, end).match(unknown);
            if (unknownInSpan) span.length += unknownInSpan.length * (marker.length - 1);
            offset = end;
        }
        converted.text = original.replace(unknown, marker);
        return matches.length;
    }

    function mtrHostReplace(info, text, settings, plan, fontCache, document, unknownCount) {
        if (typeof text !== "string" || text.length === 0) {
            return { ok: false, code: "INVALID_REPLACEMENT", reason: "Empty or invalid replacement text" };
        }
        var unsafe = unsafeTextReason(text);
        if (unsafe) return { ok: false, code: "UNSAFE_TEXT_CHARACTER", reason: unsafe };
        var replace = settings && settings.action === "replace";
        var payload = " " + text;
        var target, scope, actualIndex, count, positions, errorColor;
        var channels = settings && settings.errorColor || mtrDefaultErrorColor();
        var prefix = 1;
        var separatorStage = "unwritten";
        var code = "INSERTION_CHECK";
        try {
            target = mtrHostMutationTarget(info);
            if (!target.ok) return target;
            actualIndex = target.index;
            scope = mtrHostInsertionScope(target.character, info.rectangle);
            if (unknownCount) {
                // A form containing a diagnostic marker is known before anything is written.
                code = "ERROR_COLOR_SWATCH";
                errorColor = mtrHostErrorSwatch(document, channels);
                mtrHostCheckColorRange(scope, info.rectangle, 0, "");
            }
            var link = mtrHostCheckedLink(info);
            if (!link.ok) return link;
            code = "INSERTION_WRITE";
            separatorStage = "staging";
            scope.point.contents = payload;
            count = scope.characters.length - scope.before;
            mtrHostVerifyText(scope.characters, scope.start, count, payload, "INSERTION_VERIFY");
            separatorStage = "present";
            if (replace && !unknownCount) {
                code = "REPLACEMENT_SEPARATOR";
                var separator = scope.characters.item(scope.start);
                if (separator.contents !== " ") mtrHostError(code, "The staging space is not a separate InDesign character");
                separatorStage = "removing";
                separator.remove();
                payload = text;
                prefix = 0;
                count = scope.characters.length - scope.before;
                mtrHostVerifyText(scope.characters, scope.start, count, payload, code);
                separatorStage = "absent";
            }
            if (plan) {
                code = "FORMAT_APPLY";
                positions = mtrHostApplyFormat(scope, payload, count, plan, prefix, fontCache);
                mtrHostVerifyText(scope.characters, scope.start, scope.characters.length - scope.before, payload, "FORMAT_TEXT");
            }
            var lookups = replace && !unknownCount ? mtrHostOriginalLookups(info, document) : [];
            code = "ANCHOR_CHANGED";
            var current = mtrHostMutationTarget(info);
            if (!current.ok) mtrHostError(current.code, current.reason);
            if (current.index !== actualIndex || !mtrHostScopeAnchor(scope, info.rectangle)) {
                mtrHostError(code, "Cannot verify the formula anchor before completing this item");
            }
            if (unknownCount) {
                mtrHostError("SOURCE_UNKNOWN_CHARACTER", "Unresolved U+FFFD in source formula: " + unknownCount +
                    ". The inserted text uses [?] to show the missing character.");
            }
            if (replace) {
                // No text or formatting operation follows the final native deletion.
                code = "REPLACEMENT_WRITE";
                var nativeError = "";
                try { current.character.remove(); }
                catch (eRemove) { nativeError = String(eRemove); }
                var state = mtrHostOriginalState(info, lookups, nativeError);
                if (state === "present") {
                    mtrHostRefreshTarget(info, document);
                    mtrHostError(code, nativeError || "The host left the original formula in place");
                }
                if (state === "unverified") {
                    return { ok: false, error: true, actualIndex: actualIndex, positions: positions,
                        code: "REPLACEMENT_STATUS_UNVERIFIED", review: true,
                        nativeNote: (nativeError || "The native delete returned") + "; the original formula status is unverified",
                        reason: "The final native delete could not be confirmed" + (nativeError ? ": " + nativeError : "") };
                }
                if (nativeError) {
                    return { ok: true, actualIndex: actualIndex, positions: positions, review: true,
                        code: "REPLACEMENT_COMMITTED_WITH_NATIVE_WARNING",
                        nativeNote: "REPLACEMENT_COMMITTED_WITH_NATIVE_WARNING: original removed after successful pre-delete checks: " +
                        nativeError };
                }
            }
            return { ok: true, actualIndex: actualIndex, positions: positions };
        } catch (e) {
            var kept = target && target.ok ? mtrHostKeepOutput(scope, info, target.character,
                text, document, channels, errorColor, separatorStage) : null;
            return { ok: false, error: true, actualIndex: actualIndex, code: (e && e.mtrHostCode) || code,
                reason: String(e), kept: kept };
        }
    }

    function mtrHostRectMatches(rect, info) {
        return rect && rect.isValid && mtrHostTypeName(rect) === "Rectangle" &&
            (typeof info.rectId !== "number" || rect.id === info.rectId);
    }

    function mtrHostRefreshTarget(info, document) {
        if (mtrHostRectMatches(info.rectangle, info) && info.graphic && info.graphic.isValid &&
                mtrHostSameRect(info.graphic.parent, info.rectangle)) return;
        if (!document || typeof info.rectId !== "number") return;
        // Changes to layout can invalidate specifiers captured during the selection scan.
        var rect = info.rectangle;
        if (!mtrHostRectMatches(rect, info)) {
            try { rect = document.rectangles.itemByID(info.rectId); } catch (eRectangle) {}
        }
        if (!mtrHostRectMatches(rect, info)) {
            try { rect = document.pageItems.itemByID(info.rectId); } catch (eItem) {}
        }
        if (!mtrHostRectMatches(rect, info)) return;
        var graphics = rect.allGraphics || rect.graphics;
        for (var i = 0; graphics && i < graphics.length; i++) {
            var graphic = graphics[i], link = graphic && graphic.isValid && graphic.itemLink;
            if (link && link.isValid && (typeof info.linkId !== "number" || link.id === info.linkId) &&
                    mtrHostCanonicalPath(link.filePath) === info.path) {
                info.rectangle = rect;
                info.graphic = graphic;
                return;
            }
        }
    }

    function mtrHostLogValue(value) {
        if (value === null || typeof value === "undefined" || value === "") return "-";
        return String(value).replace(/[\r\n\t]/g, " ");
    }

    function mtrHostLogPayload(text) {
        // A payload can contain arbitrary line breaks and even lines that
        // resemble log fields. Prefix those lines so only real fields match.
        return text.replace(/(^|\r\n|[\r\n])(?=(?:\| |[A-Z][A-Za-z_ ]*: |Equation \d+\/\d+|(?:REPLACED|INSERTED)(?:[\r\n]|$)|\[\d{4}-\d{2}-\d{2} ))/g,
            "$1| ");
    }

    function mtrHostSourcePreview(text) {
        if (typeof text !== "string" || !text.length) return "";
        if (text.length <= 2048) return text;
        var first = 1024, last = text.length - 1024;
        if (/[\uD800-\uDBFF]/.test(text.charAt(first - 1))) first--;
        if (/[\uDC00-\uDFFF]/.test(text.charAt(last))) last++;
        return text.substring(0, first) + "\r\n[... " + (last - first) +
            " UTF-16 units omitted ...]\r\n" + text.substring(last);
    }

    function mtrHostLogSource(record, info, bytes, source) {
        var transport = source.transport || {};
        record.push("Source: bytes=" + mtrHostLogValue(typeof bytes === "string" ? bytes.length : null) + " mode=" + mtrHostLogValue(transport.mode) +
            " encoding=" + mtrHostLogValue(transport.encoding) + " bom=" + mtrHostLogValue(transport.bom) +
            " marker_byte=" + mtrHostLogValue(transport.markerByte) +
            " payload_bytes=" + mtrHostLogValue(transport.payloadBytes) +
            " declared=" + mtrHostLogValue(transport.declared) + " format=" + info.ext);
        var i;
        for (i = 0; i < source.notes.length; i++) record.push("Source note: " + mtrHostLogValue(source.notes[i]));
        for (i = 0; i < source.attempts.length; i++) {
            var attempt = source.attempts[i];
            if (source.ok && source.attempts.length === 1) break;
            record.push("Source attempt: mode=" + attempt.mode + " marker_byte=" + attempt.markerByte +
                " bom=" + mtrHostLogValue(attempt.bom) + " declared=" + mtrHostLogValue(attempt.declared) +
                " encoding=" + mtrHostLogValue(attempt.encoding) + " code=" + attempt.code +
                (attempt.reason ? " reason=" + mtrHostLogValue(attempt.reason) : ""));
        }
        if (source.preview) record.push("Decoded source preview:\r\n" + mtrHostLogPayload(source.preview));
    }

    function mtrHostLocation(record, result) {
        if (result.path && typeof result.offset === "number") {
            record.push("Location: path=" + result.path + " offset_utf16=" + result.offset);
        } else if (result.path) {
            record.push("Location: path=" + result.path);
        }
    }

    function mtrHostNewResult(settings) {
        return { found: 0, replaced: 0, inserted: 0, skipped: 0, errors: 0, review: 0, kept: 0,
            reasonTotals: {}, status: "COMPLETED", message: "", settings: settings,
            fontCache: {}, progress: null, document: null };
    }

    function mtrHostCountResult(result, outcome, stage, code) {
        if (outcome === "REPLACED") result.replaced++;
        else if (outcome === "INSERTED") result.inserted++;
        else if (outcome === "SKIP") result.skipped++;
        else result.errors++;
        if (outcome !== "REPLACED" && outcome !== "INSERTED") {
            var key = outcome + "/" + stage + "/" + code;
            result.reasonTotals[key] = (result.reasonTotals[key] || 0) + 1;
        }
    }

    function mtrHostProcessItem(result, info, number, total) {
        var started = new Date().getTime();
        var settings = result.settings || { action: "replace", format: "tags" };
        var append = settings.action === "append";
        var direct = settings.format === "direct";
        var stage = "read";
        var outcome = "ERROR";
        var code = "SOURCE_READ";
        var record = ["Equation " + number + "/" + total, "File: " + mtrHostLogValue(info.path), "Initial text index: " + info.textIndex,
            "Object: eqn=" + info.equation + " graphic_index=" + info.graphicIndex +
            " rectangle_id=" + mtrHostLogValue(info.rectId) + " link_id=" + mtrHostLogValue(info.linkId) +
            " story_id=" + mtrHostLogValue(info.storyId)];
        try {
            mtrHostRefreshTarget(info, result.document);
            var link = mtrHostCheckedLink(info);
            if (!link.ok) {
                outcome = "SKIP";
                code = link.code;
                record.push(outcome + ": " + mtrHostLogValue(link.reason));
                return;
            }
            var bytes = mtrHostReadBytes(info.file);
            stage = "extract";
            var source = extractMathMLFromBytes(bytes, info.ext);
            mtrHostLogSource(record, info, bytes, source);
            if (!source.ok) {
                stage = source.stage || stage;
                code = source.code;
                outcome = code === "SOURCE_ERROR" || code === "XML_INTERNAL_ERROR" ? "ERROR" : "SKIP";
                mtrHostLocation(record, source);
                record.push(outcome + ": " + mtrHostLogValue(source.reason));
                return;
            }
            record.push("MathML length (UTF-16): " + source.xml.length,
                "Input MathML:\r\n" + mtrHostLogPayload(source.xml));
            stage = "convert";
            var converted = convertMathML(source.xml, direct);
            for (var j = 0; j < converted.notes.length; j++) record.push("Conversion note: " + mtrHostLogValue(converted.notes[j]));
            if (!converted.ok) {
                stage = converted.stage || stage;
                code = converted.code;
                outcome = code === "CONVERSION_ERROR" || code === "XML_INTERNAL_ERROR" ? "ERROR" : "SKIP";
                mtrHostLocation(record, converted);
                var reason = converted.reason;
                var prefix = code + ": ";
                if (reason.indexOf(prefix) === 0) reason = reason.substring(prefix.length);
                record.push(outcome + ": " + code + " at " + (converted.path || "/") + ": " + mtrHostLogValue(reason));
                return;
            }
            var unknownCount = mtrHostMarkUnknown(converted);
            if (unknownCount) record.push("Unknown source characters: count=" + unknownCount + " code=U+FFFD marker=[?]");
            var operation = append || unknownCount ? "Insertion" : "Replacement";
            var output = append || unknownCount ? " " + converted.text : converted.text;
            record.push(operation + " length (UTF-16): " + output.length,
                operation + " text:\r\n" + mtrHostLogPayload(output));
            if (direct) {
                record.push("Direct format spans: " + converted.plan.length + " (excludes the separator space)");
                var formats = [];
                for (var k = 0; k < converted.plan.length; k++) {
                    var span = converted.plan[k];
                    formats.push(span.length + "/" + (span.bold ? "b" : "-") + (span.italic ? "i" : "-") + "/" + span.level);
                }
                record.push("Direct format (UTF-16/bold-italic/level): " + formats.join(","));
            }
            stage = append || unknownCount ? "insert" : "replace";
            mtrHostRefreshTarget(info, result.document);
            var replacement = mtrHostReplace(info, converted.text, settings, converted.plan, result.fontCache,
                result.document, unknownCount);
            if (typeof replacement.actualIndex === "number") record.push("Actual text index: " + replacement.actualIndex);
            if (replacement.review) result.review++;
            if (replacement.nativeNote) record.push("Native result after final delete: " + mtrHostLogValue(replacement.nativeNote));
            if (!replacement.ok) {
                outcome = replacement.error ? "ERROR" : "SKIP";
                code = replacement.code;
                var kept = replacement.kept;
                if (kept) {
                    if (kept.review) result.review++;
                    if (kept.original && kept.output) result.kept++;
                    var textStatus = "none";
                    if (kept.output) textStatus = "yes";
                    else if (kept.review) textStatus = "unverified";
                    record.push("Kept on error: original=" + (kept.original ? "yes" : "unverified") + " text=" + textStatus);
                    if (typeof kept.actual === "string") record.push("Kept text:\r\n" + mtrHostLogPayload(mtrHostSourcePreview(kept.actual)));
                    if (kept.color) record.push("Error text color: CMYK(" + kept.color + ")");
                    if (kept.colorFailure) record.push("Error text color failure: " + mtrHostLogValue(kept.colorFailure));
                    for (var note = 0; note < kept.notes.length; note++) record.push("Note: " + mtrHostLogValue(kept.notes[note]));
                }
                record.push(outcome + ": " + mtrHostLogValue(replacement.reason));
                return;
            }
            var positions = replacement.positions;
            if (positions && (positions.up || positions.down)) {
                record.push("Index placement: native_position up=" + positions.up + " down=" + positions.down);
            }
            outcome = append ? "INSERTED" : "REPLACED";
            code = replacement.code || "OK";
            record.push(outcome);
        } catch (eItem) {
            outcome = "ERROR";
            code = (eItem && eItem.mtrHostCode) || stage.toUpperCase() + "_ERROR";
            record.push("ERROR: " + mtrHostLogValue(eItem));
        } finally {
            mtrHostCountResult(result, outcome, stage, code);
            record.push("Result: outcome=" + outcome + " stage=" + stage + " code=" + code +
                " elapsed_ms=" + Math.max(0, new Date().getTime() - started));
            mtrHostLog(record, "equation " + number + " (Eqn" + info.equation + ")");
        }
    }

    function mtrHostProgressWarning(stage, error) {
        try {
            mtrHostLog("Progress window " + stage + ": " + mtrHostLogValue(error), "progress window");
        } catch (eLog) {}
    }

    function mtrHostOpenProgress() {
        var progress = { window: null, phase: "scan", done: 0, total: 0, lastUpdate: 0 };
        try {
            var window = new Window("palette", "MT-Replacer", undefined, { closeButton: false });
            progress.window = window;
            window.orientation = "column";
            window.alignChildren = "fill";
            window.margins = 16;
            progress.status = window.add("statictext", undefined, mtrUI("Scanning the selection…", "Проверка выделенной области…"));
            progress.status.preferredSize = [430, -1];
            progress.bar = window.add("progressbar", undefined, 0, 100);
            progress.bar.preferredSize = [430, 14];
            progress.counts = window.add("statictext", undefined, " ");
            progress.counts.preferredSize = [430, -1];
            window.center();
            window.show();
            window.update();
            progress.lastUpdate = new Date().getTime();
            return progress;
        } catch (eOpen) {
            mtrHostProgressWarning("open failed", eOpen);
            mtrHostCloseProgress(progress);
            return null;
        }
    }

    function mtrHostUpdateProgress(progress, phase, done, total, result, force) {
        if (!progress || !progress.window) return;
        var now = new Date().getTime();
        var reachedEnd = total > 0 && done >= total && done !== progress.done;
        if (!force && !reachedEnd && progress.phase === phase && progress.total === total &&
                now >= progress.lastUpdate && now - progress.lastUpdate < 100) return;

        try {
            if (phase === "process") {
                progress.status.text = mtrUI("Processed formulas: ", "Обработано формул: ") + done + " / " + total;
                var appendMode = result.settings && result.settings.action === "append";
                var changed = appendMode ? mtrUI("Inserted: ", "Вставлено: ") + result.inserted :
                    mtrUI("Replaced: ", "Заменено: ") + result.replaced;
                progress.counts.text = changed + mtrUI("    Skipped: ", "    Пропущено: ") + result.skipped +
                    mtrUI("    Errors: ", "    Ошибок: ") + result.errors;
            } else {
                progress.status.text = total > 0 ?
                    mtrUI("Scanning graphics: ", "Проверка графики: ") + done + " / " + total :
                    mtrUI("Scanning the selection…", "Проверка выделенной области…");
                progress.counts.text = " ";
            }
            progress.bar.value = total > 0 ? Math.max(0, Math.min(100, done * 100 / total)) : 0;
            progress.window.update();
            progress.lastUpdate = now;
            progress.phase = phase;
            progress.done = done;
            progress.total = total;
        } catch (eUpdate) {
            mtrHostProgressWarning("update failed", eUpdate);
            mtrHostCloseProgress(progress);
        }
    }

    function mtrHostCloseProgress(progress) {
        if (!progress || !progress.window) return;
        var window = progress.window;
        progress.window = null;
        // Hide the palette even if dismissal is deferred while InDesign is in the background.
        try { window.hide(); } catch (eHide) {}
        try { window.close(); }
        catch (eClose) { mtrHostProgressWarning("close failed", eClose); }
    }


    function mtrHostProcessSelection(result) {
        if (app.documents.length === 0) {
            result.status = "NO_DOCUMENT";
            result.message = mtrUI("No document is open.", "Нет открытого документа.");
            mtrHostLog("No open document.");
            return;
        }
        var selected = app.selection;
        if (selected.length === 0) {
            result.status = "NO_SELECTION";
            result.message = mtrUI("Select a range of text first.", "Сначала выделите текстовую область.");
            mtrHostLog("No selection.");
            return;
        }
        var textObj = mtrHostGetTextContainer(selected[0]);
        var selectedCharacters = null;
        try { if (textObj) selectedCharacters = textObj.characters.length; } catch (eSelectionLength) {}
        mtrHostLog("Selection: items=" + selected.length + " first=" + mtrHostLogValue(mtrHostTypeName(selected[0])) +
            " container=" + mtrHostLogValue(mtrHostTypeName(textObj)) + " characters=" + mtrHostLogValue(selectedCharacters));
        if (!textObj) {
            result.status = "UNSUPPORTED_SELECTION";
            result.message = mtrUI("Select text or a text range.", "Нужно выделить текст или текстовый диапазон.");
            mtrHostLog("The first selection is not a text container.");
            return;
        }
        result.document = app.activeDocument;
        result.progress = mtrHostOpenProgress();
        var stats = mtrHostScanStats();
        var items = mtrHostCollect(textObj, stats, result.progress);
        result.found = items.length;
        mtrHostLog("Scan: graphics=" + stats.graphics + " eligible=" + items.length + " name_matches=" + stats.nameMatches +
            " missing_files=" + stats.missingFiles + " unverified_anchors=" + stats.unverifiedAnchors +
            " duplicates=" + stats.duplicates + " errors=" + stats.errors + " scan_failed=" + (stats.failed ? 1 : 0) +
            " invalid_graphics=" + stats.invalidGraphics + " other_parents=" + stats.otherParents +
            " no_links=" + stats.noLinks + " nonmatching_names=" + stats.nonmatches, "scan summary");
        if (stats.failed) {
            result.status = "COLLECTION_FAILED";
            result.message = mtrUI("Cannot read the graphics in the selection. See the log for details.", "Не удалось прочитать список графики в выделении. Подробности в журнале.");
            return;
        }
        mtrHostLog("Matching equation graphics: " + items.length);
        if (items.length === 0) {
            result.status = stats.errors ? "SCAN_ERRORS" : "NO_CANDIDATES";
            result.message = mtrUI("The selection contains no eligible anchored Eqn<number> files with EPS, WMF or GIF extensions.", "В выделенном тексте не найдено привязанных файлов Eqn<цифры> с расширением EPS, WMF или GIF.");
        } else {
            items.sort(function (a, b) { return b.textIndex - a.textIndex; });
            mtrHostUpdateProgress(result.progress, "process", 0, items.length, result);
            for (var i = 0; i < items.length; i++) {
                mtrHostProcessItem(result, items[i], i + 1, items.length);
                mtrHostUpdateProgress(result.progress, "process", i + 1, items.length, result);
            }
            var append = result.settings && result.settings.action === "append";
            result.message = mtrUI("Done.", "Готово.");
            result.message += (append ? mtrUI("\r\nInserted after formula: ", "\r\nВставлено после формулы: ") + result.inserted : mtrUI("\r\nReplaced: ", "\r\nЗаменено: ") + result.replaced) +
                mtrUI("\r\nSkipped: ", "\r\nПропущено: ") + result.skipped + mtrUI("\r\nErrors: ", "\r\nОшибок: ") + result.errors;
            if (result.kept) {
                result.message += mtrUI("\r\nText kept beside its formula after an error: ", "\r\nОставлен текст рядом с исходной формулой при ошибке: ") + result.kept;
            }
            if (result.review) {
                result.status = "COMPLETED_WITH_UNVERIFIED_EDITS";
                result.message += mtrUI("\r\nFormula edits to review (see the log): ", "\r\nПравки формул, требующие проверки по журналу: ") + result.review;
            } else if (stats.errors) result.status = "COMPLETED_WITH_SCAN_ERRORS";
            else if (result.errors) result.status = "COMPLETED_WITH_ERRORS";
        }
        if (stats.missingFiles || stats.unverifiedAnchors || stats.errors) {
            result.message += mtrUI("\r\nDuring collection: missing files — ", "\r\nПри отборе: отсутствуют файлы — ") + stats.missingFiles +
                mtrUI(", unverified anchors — ", ", не найдены якоря — ") + stats.unverifiedAnchors + mtrUI(", errors — ", ", ошибки — ") + stats.errors + ".";
        }
    }

    function mtrHostRunContext(settings) {
        var hostVersion, documentName;
        try { hostVersion = app.version; } catch (eVersion) {}
        try { if (app.documents.length) documentName = app.activeDocument.name; } catch (eDocument) {}
        return "Run: version=" + MTR_VERSION + " log_format=2 indesign=" + mtrHostLogValue(hostVersion) +
            " document=" + mtrHostLogValue(documentName) +
            " action=" + settings.action + " format=" + settings.format +
            " error_cmyk=" + settings.errorColor.join(",") + " edit_policy=keep_output";
    }

    function mtrHostFinishRun(result, started) {
        var reasons = [];
        for (var key in result.reasonTotals) {
            if (Object.prototype.hasOwnProperty.call(result.reasonTotals, key)) reasons.push(key + "=" + result.reasonTotals[key]);
        }
        reasons.sort();
        var processed = result.replaced + result.inserted + result.skipped + result.errors;
        mtrHostLog(["Finished: found=" + result.found + ", replaced=" + result.replaced +
            ", skipped=" + result.skipped + ", errors=" + result.errors + ", inserted=" + result.inserted +
            ", kept_on_error=" + result.kept,
            "Reason totals: " + (reasons.length ? reasons.join(", ") : "-"),
            "Run end: status=" + result.status + " processed=" + processed +
            " pending=" + (result.found - processed) + " log_failures=" + mtrHostLogFailures +
            " elapsed_ms=" + Math.max(0, new Date().getTime() - started) +
            " unverified_edits=" + result.review], "run summary");
    }

    var mtrHostUILanguage = "en";

    function mtrUI(english, russian) {
        return mtrHostUILanguage === "ru" ? russian : english;
    }

    function mtrHostLanguage() {
        function iniIn(folder) {
            var folderPath = folder && (folder.fullName || folder.absoluteURI);
            if (!folderPath) return null;
            folderPath = folderPath.replace(/\/$/, "") + "/";
            var file = new File(folderPath + "mtscript.ini");
            return file.exists ? file : null;
        }

        var local = null, publicationFolder = null;
        try {
            if (typeof app !== "undefined" && app.documents.length) {
                var document = app.activeDocument;
                if (document && document.saved !== false) {
                    var documentFile = document.fullName;
                    if (documentFile) {
                        publicationFolder = documentFile.parent || new File(documentFile).parent;
                        local = iniIn(publicationFolder);
                    }
                }
            }
        } catch (eDocument) {}

        // MT-Replacer also runs standalone, without the MT-Script kit.
        if (!local && publicationFolder && typeof $ !== "undefined" && $.fileName) {
            var kit = new File($.fileName).parent;
            var helper = new File(kit.fullName + "/MT-SettingsMigration.jsxinc");
            if (helper.exists) {
                var migrateLocal = $.evalFile(helper);
                var candidate = migrateLocal(publicationFolder, kit, /^ru/i.test(String($.locale)), document);
                if (candidate.exists) local = candidate;
            }
        }
        try {
            var file = local;
            if (!file && typeof $ !== "undefined" && $.fileName) file = iniIn(new File($.fileName).parent);
            if (!file) return "en";

            var bytes = mtrHostReadBytes(file);
            if (typeof bytes !== "string" || bytes.length !== Number(file.length)) return "en";
            var bom = bytes.substr(0, 2);
            var text = bytes;
            if (bom === "\xFF\xFE" || bom === "\xFE\xFF") {
                text = mtrHostStrictUTF16(bytes.substring(2), bom === "\xFF\xFE" ? "utf16le" : "utf16be");
            } else if (bytes.length > 1 && (bytes.charCodeAt(0) === 0 || bytes.charCodeAt(1) === 0)) {
                text = mtrHostStrictUTF16(bytes, bytes.charCodeAt(1) === 0 ? "utf16le" : "utf16be");
            } else if (bytes.substr(0, 3) === "\xEF\xBB\xBF") {
                text = mtrHostStrictUTF8(bytes.substring(3));
            }

            var lines = text.split(/\r\n|\r|\n/);
            var section = "", sawSection = false, value = "", match;
            for (var i = 0; i < lines.length; i++) {
                match = /^\s*\[(.*?)\]\s*(?:[;#].*)?$/.exec(lines[i]);
                if (match) {
                    section = match[1].replace(/^\s+|\s+$/g, "").toLowerCase();
                    sawSection = true;
                } else if (section === "general") {
                    match = /^\s*Language\s*=\s*(.*?)\s*$/i.exec(lines[i]);
                    if (match) value = match[1];
                }
            }
            // MT-Dialog also reads the language from position 15 in its legacy settings format.
            if (!sawSection && lines.length > 14 && /^\s*(PC|Mac)\s*$/i.test(lines[13])) value = lines[14];
            value = value.replace(/^\s+|\s+$/g, "");
            if (value.length > 1 && ((value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') ||
                    (value.charAt(0) === "'" && value.charAt(value.length - 1) === "'"))) {
                value = value.substring(1, value.length - 1).replace(/^\s+|\s+$/g, "");
            }
            return /^(Russian|ru)$/i.test(value) ? "ru" : "en";
        } catch (eIni) {
            return "en";
        }
    }

    var MTR_SETTINGS_FILENAME = "MT-Replacer.ini";

    function mtrDefaultErrorColor() {
        return [0, 100, 100, 0];
    }

    function mtrParseCMYKChannel(value) {
        var token = String(value).replace(/^[ \t]+|[ \t]+$/g, "");
        if (!/^[0-9]{1,3}(?:\.[0-9]{1,2})?$/.test(token)) return null;
        var number = Number(token);
        return number <= 100 ? number : null;
    }

    function mtrParseErrorColor(value) {
        var parts = value.split(",");
        if (parts.length !== 4) return null;
        for (var i = 0; i < parts.length; i++) {
            parts[i] = mtrParseCMYKChannel(parts[i]);
            if (parts[i] === null) return null;
        }
        return parts;
    }

    function mtrRunSettingsFile() {
        if (typeof $ === "undefined" || !$.fileName) {
            throw new Error("Cannot determine the script folder");
        }
        var folder = new File($.fileName).parent;
        if (!folder || !folder.exists) throw new Error("The script folder does not exist");
        return new File(folder.absoluteURI.replace(/\/$/, "") + "/" + MTR_SETTINGS_FILENAME);
    }

    function mtrReadRunSettings() {
        var settings = { action: "replace", format: "tags", errorColor: mtrDefaultErrorColor(), reason: "" };
        var file, opened = false;
        try {
            file = mtrRunSettingsFile();
            if (!file.exists) return settings;
            if (!file.open("r")) throw new Error(file.error || "Cannot open the settings file");
            opened = true;
            var source = file.read();
            if (file.error) throw new Error(file.error);
            if (file.close() === false) throw new Error(file.error || "Cannot close the settings file");
            opened = false;

            var lines = source.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
            var inSettings = true;
            for (var i = 0; i < lines.length; i++) {
                var section = /^[ \t]*\[(.*?)\][ \t]*(?:[;#].*)?$/.exec(lines[i]);
                if (section) {
                    inSettings = section[1].replace(/^[ \t]+|[ \t]+$/g, "").toLowerCase() === "mt-replacer";
                    continue;
                }
                if (!inSettings) continue;
                var pair = /^[ \t]*(action|format|error_cmyk)[ \t]*=[ \t]*([^;#]*)/i.exec(lines[i]);
                if (!pair) continue;
                var key = pair[1].toLowerCase(), value = pair[2].replace(/[ \t]+$/, "").toLowerCase();
                if (key === "action" && (value === "replace" || value === "append")) settings.action = value;
                if (key === "format" && (value === "tags" || value === "direct")) settings.format = value;
                if (key === "error_cmyk") {
                    var channels = mtrParseErrorColor(value);
                    if (channels) settings.errorColor = channels;
                    else settings.reason = "Invalid error_cmyk in MT-Replacer.ini";
                }
            }
        } catch (error) {
            settings.reason = String(error.message || error);
        } finally {
            if (opened) {
                try { file.close(); } catch (errorClose) {}
            }
        }
        return settings;
    }

    function mtrSaveRunSettings(settings) {
        var stageURI, backup, staged, installed = false, backedUp = false, opened = false;
        var reason = "";
        try {
            var file = mtrRunSettingsFile();
            var prefix = file.absoluteURI + ".";
            do {
                var token = new Date().getTime() + "-" + Math.floor(Math.random() * 1000000000);
                stageURI = prefix + token + ".tmp";
                staged = new File(stageURI);
                backup = new File(prefix + token + ".bak");
            } while (staged.exists || backup.exists);
            staged.encoding = "UTF-8";
            if (!staged.open("w")) throw new Error(staged.error || "Cannot create a temporary settings file");
            opened = true;
            var data = "[MT-Replacer]\r\naction=" + settings.action + "\r\nformat=" + settings.format +
                "\r\nerror_cmyk=" + settings.errorColor.join(",") + "\r\n";
            if (staged.write(data) === false) throw new Error(staged.error || "Cannot write settings");
            if (staged.close() === false) throw new Error(staged.error || "Cannot close the temporary settings file");
            opened = false;

            if (file.exists) {
                if (!file.rename(backup.name)) throw new Error(file.error || "Cannot make a backup of previous settings");
                backedUp = true;
            }
            if (!staged.rename(MTR_SETTINGS_FILENAME)) throw new Error(staged.error || "Cannot install the new settings file");
            installed = true;
        } catch (error) {
            reason = String(error.message || error);
        } finally {
            if (opened) {
                try { staged.close(); } catch (errorClose) {}
            }
            if (backedUp) {
                try {
                    if (installed) {
                        if (!backup.remove()) reason = "Cannot remove the settings backup " + backup.fsName;
                    } else if (!backup.rename(MTR_SETTINGS_FILENAME)) {
                        reason += "\nPrevious settings remain in " + backup.fsName;
                    }
                } catch (errorBackup) {
                    reason += (reason ? "\n" : "") + "Cannot finalize the settings backup " + backup.fsName;
                }
            }
            if (!installed && stageURI) {
                try {
                    var unused = new File(stageURI);
                    if (unused.exists) unused.remove();
                } catch (errorCleanup) {}
            }
        }
        return { ok: installed, reason: reason };
    }

    function mtrShowRunSettings(settings) {
        function addPanelTopMargin(panel) {
            var margins = panel.margins;
            if (margins && typeof margins.top === "number") {
                margins = [margins.left, margins.top, margins.right, margins.bottom];
            } else if (!margins || margins.length !== 4) {
                var value = typeof margins === "number" ? margins : 15;
                margins = [value, value, value, value];
            }
            panel.margins = [margins[0], margins[1] + 8, margins[2], margins[3]];
        }

        var dialog = new Window("dialog", "MT-Replacer");
        dialog.orientation = "column";
        dialog.alignChildren = "fill";

        var actions = dialog.add("panel", undefined, mtrUI("Action for formulas in the selection", "Действие с формулами в выделении"));
        actions.orientation = "column";
        actions.alignChildren = "left";
        addPanelTopMargin(actions);
        var replace = actions.add("radiobutton", undefined, mtrUI("Replace formulas with text", "Заменять формулы текстом"));
        var appendText = actions.add("radiobutton", undefined, mtrUI("Insert text after the formula, separated by a space", "Вставлять текст после формулы через пробел"));
        replace.value = settings.action !== "append";
        appendText.value = !replace.value;

        var formats = dialog.add("panel", undefined, mtrUI("Text formatting", "Оформление текста"));
        formats.orientation = "column";
        formats.alignChildren = "left";
        addPanelTopMargin(formats);
        var tags = formats.add("radiobutton", undefined, mtrUI("Use the <b>, <i>, <up>, <down> tags", "Использовать теги <b>, <i>, <up>, <down>"));
        var direct = formats.add("radiobutton", undefined, mtrUI("Apply bold, italic, superscript and subscript", "Применять жирный, курсив, верхний и нижний индексы"));
        tags.value = settings.format !== "direct";
        direct.value = !tags.value;

        var errorColor = dialog.add("panel", undefined, mtrUI("Text color on error (CMYK, %)", "Цвет текста при ошибке (CMYK, %)"));
        errorColor.orientation = "row";
        errorColor.alignChildren = "center";
        addPanelTopMargin(errorColor);
        var labels = ["C", "M", "Y", "K"], fields = [];
        for (var i = 0; i < labels.length; i++) {
            var channel = errorColor.add("group");
            channel.orientation = "row";
            channel.spacing = 4;
            channel.add("statictext", undefined, labels[i]);
            var field = channel.add("edittext", undefined, String(settings.errorColor[i]));
            field.characters = 6;
            fields.push(field);
        }
        function readErrorColor() {
            var values = [];
            for (var i = 0; i < fields.length; i++) {
                var value = mtrParseCMYKChannel(fields[i].text.replace(",", "."));
                if (value === null) {
                    alert(mtrUI("Enter a percentage from 0 to 100 for each CMYK channel, with up to two decimal places.",
                        "Укажите для каждого канала CMYK процент от 0 до 100, до двух знаков после запятой."));
                    fields[i].active = true;
                    return null;
                }
                values.push(value);
            }
            return values;
        }

        var buttons = dialog.add("group");
        buttons.alignment = "right";
        var start = buttons.add("button", undefined, mtrUI("Start", "Начать"), { name: "ok" });
        var cancel = buttons.add("button", undefined, mtrUI("Cancel", "Отмена"), { name: "cancel" });
        dialog.defaultElement = start;
        dialog.cancelElement = cancel;
        start.onClick = function () {
            if (readErrorColor()) dialog.close(1);
        };

        if (dialog.show() !== 1) return null;
        var channels = readErrorColor();
        if (!channels) return null;
        return { action: appendText.value ? "append" : "replace",
            format: direct.value ? "direct" : "tags", errorColor: channels };
    }


    function main() {
        try { mtrHostUILanguage = mtrHostLanguage(); }
        catch (eMigration) {
            alert(String(eMigration.message || eMigration));
            return;
        }
        var initial, settings;
        try {
            initial = mtrReadRunSettings();
            settings = mtrShowRunSettings(initial);
        } catch (eDialog) {
            alert(mtrUI("Cannot open the MT-Replacer dialog.\r\n", "Не удалось открыть окно MT-Replacer.\r\n") + String(eDialog));
            return;
        }
        if (!settings) return;
        var started = new Date().getTime();
        var save = mtrSaveRunSettings(settings);
        mtrHostInitLog();
        mtrHostRunResult = mtrHostNewResult(settings);
        var message = "";
        try {
            var context = [mtrHostRunContext(settings)];
            if (initial.reason) context.push("INI read: " + mtrHostLogValue(initial.reason));
            if (save.reason) context.push("INI write: " + mtrHostLogValue(save.reason));
            if (mtrHostLogFile) context.push("Log file: " + mtrHostLogValue(mtrHostLogFile.fsName));
            for (var i = 0; i < mtrHostLogFallback.length; i++) context.push("Log fallback: " + mtrHostLogValue(mtrHostLogFallback[i]));
            mtrHostLog(context, "run context");
            if (typeof app === "undefined") throw new Error("InDesign application is unavailable");
            mtrHostProcessSelection(mtrHostRunResult);
            if (!mtrHostRunResult.message) throw new Error("The conversion batch did not return a result");
            message = mtrHostRunResult.message;
        } catch (eMain) {
            mtrHostRunResult.status = "FATAL";
            mtrHostLog("FATAL: " + mtrHostLogValue(eMain), "run failure");
            message = mtrUI("Error: ", "Ошибка: ") + String(eMain);
        } finally {
            mtrHostCloseProgress(mtrHostRunResult.progress);
            mtrHostFinishRun(mtrHostRunResult, started);
        }
        if (!save.ok) message += mtrUI("\r\nCannot save MT-Replacer.ini. Settings apply to this run only. ", "\r\nНе удалось сохранить MT-Replacer.ini. Настройки действуют только для этого запуска. ") + save.reason;
        if (mtrHostLogFile) message += mtrUI("\r\nLog: ", "\r\nЛог: ") + mtrHostLogFile.fsName;
        if (mtrHostLogProblem) {
            message += mtrUI("\r\nCould not write the complete log: ", "\r\nНе удалось полностью записать лог: ") + mtrHostLogProblem;
            if (mtrHostLogFailures) message += mtrUI("\r\nLog append failures: ", "\r\nСбоев дозаписи журнала: ") + mtrHostLogFailures;
        }
        alert(message);
    }

    /* Legacy single-byte tables are used only for an explicit XML encoding declaration. */
    var MTR_HOST_CP1251 = "\u0402\u0403\u201a\u0453\u201e\u2026\u2020\u2021\u20ac\u2030\u0409\u2039\u040a\u040c\u040b\u040f\u0452\u2018\u2019\u201c\u201d\u2022\u2013\u2014\ufffd\u2122\u0459\u203a\u045a\u045c\u045b\u045f\u00a0\u040e\u045e\u0408\u00a4\u0490\u00a6\u00a7\u0401\u00a9\u0404\u00ab\u00ac\u00ad\u00ae\u0407\u00b0\u00b1\u0406\u0456\u0491\u00b5\u00b6\u00b7\u0451\u2116\u0454\u00bb\u0458\u0405\u0455\u0457\u0410\u0411\u0412\u0413\u0414\u0415\u0416\u0417\u0418\u0419\u041a\u041b\u041c\u041d\u041e\u041f\u0420\u0421\u0422\u0423\u0424\u0425\u0426\u0427\u0428\u0429\u042a\u042b\u042c\u042d\u042e\u042f\u0430\u0431\u0432\u0433\u0434\u0435\u0436\u0437\u0438\u0439\u043a\u043b\u043c\u043d\u043e\u043f\u0440\u0441\u0442\u0443\u0444\u0445\u0446\u0447\u0448\u0449\u044a\u044b\u044c\u044d\u044e\u044f";
    var MTR_HOST_CP1252 = "\u20ac\ufffd\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\ufffd\u017d\ufffd\ufffd\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\ufffd\u017e\u0178\u00a0\u00a1\u00a2\u00a3\u00a4\u00a5\u00a6\u00a7\u00a8\u00a9\u00aa\u00ab\u00ac\u00ad\u00ae\u00af\u00b0\u00b1\u00b2\u00b3\u00b4\u00b5\u00b6\u00b7\u00b8\u00b9\u00ba\u00bb\u00bc\u00bd\u00be\u00bf\u00c0\u00c1\u00c2\u00c3\u00c4\u00c5\u00c6\u00c7\u00c8\u00c9\u00ca\u00cb\u00cc\u00cd\u00ce\u00cf\u00d0\u00d1\u00d2\u00d3\u00d4\u00d5\u00d6\u00d7\u00d8\u00d9\u00da\u00db\u00dc\u00dd\u00de\u00df\u00e0\u00e1\u00e2\u00e3\u00e4\u00e5\u00e6\u00e7\u00e8\u00e9\u00ea\u00eb\u00ec\u00ed\u00ee\u00ef\u00f0\u00f1\u00f2\u00f3\u00f4\u00f5\u00f6\u00f7\u00f8\u00f9\u00fa\u00fb\u00fc\u00fd\u00fe\u00ff";

    main(); // MTR_ENTRY_POINT
})();
