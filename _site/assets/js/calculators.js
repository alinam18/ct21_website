/* ============================================================================
   CT21 interactive loan calculators — vanilla JS, bilingual (en/zh).
   Estimates only — rates, tax brackets and duty thresholds change over time.
   NSW stamp duty (2024-25) and 2024-25 resident tax brackets are hard-coded;
   review annually.
   ========================================================================== */
(function () {
  "use strict";

  var $root = document.getElementById("calc-app");
  if (!$root) return;
  var LANG = $root.getAttribute("data-lang") === "zh" ? "zh" : "en";

  // ---------- helpers -------------------------------------------------------
  function T(o) { return typeof o === "string" ? o : (o[LANG] || o.en); }
  var AUD0 = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
  var AUD2 = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function money(x) { return isFinite(x) ? AUD0.format(x) : "—"; }
  function money2(x) { return isFinite(x) ? AUD2.format(x) : "—"; }
  function pct(x) { return isFinite(x) ? x.toFixed(2) + "%" : "—"; }
  function yearsMonths(m) {
    if (!isFinite(m) || m <= 0) return "—";
    var y = Math.floor(m / 12), r = Math.round(m % 12);
    if (r === 12) { y += 1; r = 0; }
    return LANG === "zh" ? y + " 年 " + r + " 个月" : y + " yr " + r + " mo";
  }
  // monthly repayment for principal P, monthly rate i, n months
  function pmt(P, i, n) { return i === 0 ? P / n : P * i / (1 - Math.pow(1 + i, -n)); }
  // months to repay P at monthly rate i with repayment M
  function nper(P, i, M) {
    if (i === 0) return P / M;
    if (M <= P * i) return Infinity;
    return -Math.log(1 - P * i / M) / Math.log(1 + i);
  }

  // NSW transfer (stamp) duty, standard rates 2024-25. Thresholds index yearly.
  function nswStampDuty(v) {
    if (v <= 0) return 0;
    if (v <= 17000) return Math.max(20, v * 0.0125);
    if (v <= 36000) return 212 + (v - 17000) * 0.015;
    if (v <= 97000) return 497 + (v - 36000) * 0.0175;
    if (v <= 364000) return 1564 + (v - 97000) * 0.035;
    if (v <= 1212000) return 10909 + (v - 364000) * 0.045;
    if (v <= 3636000) return 49069 + (v - 1212000) * 0.055;
    return 182389 + (v - 3636000) * 0.07; // premium duty band (residential)
  }

  // Australian resident income tax 2024-25 (excl. offsets), + 2% Medicare levy
  function auTax(inc) {
    var t = 0;
    if (inc > 190000) t = 51638 + (inc - 190000) * 0.45;
    else if (inc > 135000) t = 31288 + (inc - 135000) * 0.37;
    else if (inc > 45000) t = 4288 + (inc - 45000) * 0.30;
    else if (inc > 18200) t = (inc - 18200) * 0.16;
    return t;
  }

  // ---------- shared field fragments ---------------------------------------
  function F(id, en, zh, def, opts) {
    var f = { id: id, label: { en: en, zh: zh }, def: def };
    if (opts) for (var k in opts) f[k] = opts[k];
    return f;
  }
  var fAmount = function (id, en, zh, def) { return F(id, en, zh, def, { step: 1000 }); };
  var fRate = function (id, en, zh, def) { return F(id, en, zh, def, { step: 0.01, suffix: "%" }); };
  var fYears = function (id, en, zh, def) { return F(id, en, zh, def, { step: 1, suffix: { en: "yrs", zh: "年" } }); };
  function R(en, zh, value) { return { label: { en: en, zh: zh }, value: value }; }

  // ---------- calculator definitions ----------------------------------------
  var CALCS = [
    {
      id: "borrowing-power",
      title: { en: "Borrowing Power Calculator", zh: "借贷能力计算器" },
      fields: [
        fAmount("inc1", "Net salary (monthly)", "净工资（每月）", 5000),
        fAmount("inc2", "Net salary 2 (monthly)", "净工资 2（每月）", 0),
        fAmount("other", "Other net income (monthly)", "其他净收入（每月）", 0),
        fAmount("living", "Living expenses (annually)", "生活开支（每年）", 26328),
        fAmount("carloan", "Car loan payment (monthly)", "车贷还款（每月）", 300),
        fAmount("otherpay", "Other payments (monthly)", "其他还款（每月）", 0),
        fAmount("cclimit", "Total credit card limits", "信用卡总额度", 5000),
        fRate("rate", "Interest Rate", "利率", 6),
        fYears("term", "Loan term", "贷款期限", 30)
      ],
      compute: function (v) {
        var income = v.inc1 + v.inc2 + v.other;
        var commitments = v.living / 12 + v.carloan + v.otherpay + v.cclimit * 0.038;
        var surplus = income - commitments;
        var iAssessed = (v.rate + 3) / 100 / 12; // 3% serviceability buffer
        var n = v.term * 12;
        var maxLoan = surplus > 0 ? surplus * (1 - Math.pow(1 + iAssessed, -n)) / iAssessed : 0;
        var repay = maxLoan > 0 ? pmt(maxLoan, v.rate / 100 / 12, n) : 0;
        return [
          R("Estimated borrowing power", "预计借贷能力", money(maxLoan)),
          R("Monthly surplus available", "每月可用盈余", money(Math.max(0, surplus))),
          R("Repayment at " + v.rate + "% (actual rate)", "按 " + v.rate + "% 实际利率的月供", money2(repay)),
          R("Assessment includes a +3% rate buffer", "评估已包含 +3% 利率缓冲", "")
        ];
      }
    },
    {
      id: "stamp-duty",
      title: { en: "Stamp Duty Calculator", zh: "印花税计算器" },
      note: { en: "NSW standard transfer duty, 2024-25 thresholds. Concessions/first-home schemes not included.", zh: "新州（NSW）标准转让印花税，2024-25 年度税阶。不含首次置业等优惠。" },
      fields: [fAmount("price", "Property value", "房产价值", 1000000)],
      compute: function (v) {
        var d = nswStampDuty(v.price);
        return [
          R("Estimated NSW stamp duty", "预计新州印花税", money(d)),
          R("Transfer fee (approx.)", "过户登记费（约）", money(180)),
          R("Mortgage registration (approx.)", "抵押登记费（约）", money(180))
        ];
      }
    },
    {
      id: "property-selling-cost",
      title: { en: "Property Selling Cost Calculator", zh: "卖房成本计算器" },
      fields: [
        fAmount("price", "Expected sale price", "预计售价", 1200000),
        fRate("comm", "Agent commission", "中介佣金", 2),
        fAmount("marketing", "Marketing costs", "营销费用", 5000),
        fAmount("legal", "Conveyancing / legal", "过户/律师费", 1500),
        fAmount("discharge", "Mortgage discharge fee", "解押费用", 350)
      ],
      compute: function (v) {
        var comm = v.price * v.comm / 100;
        var total = comm + v.marketing + v.legal + v.discharge;
        return [
          R("Agent commission", "中介佣金", money(comm)),
          R("Total selling costs", "卖房总成本", money(total)),
          R("Estimated net proceeds", "预计净得款", money(v.price - total))
        ];
      }
    },
    {
      id: "property-buying-cost",
      title: { en: "Property Buying Cost Calculator", zh: "买房成本计算器" },
      note: { en: "Stamp duty uses NSW 2024-25 standard rates.", zh: "印花税采用新州 2024-25 标准税率。" },
      fields: [
        fAmount("price", "Purchase price", "购买价格", 1000000),
        fAmount("legal", "Conveyancing / legal", "过户/律师费", 1800),
        fAmount("inspections", "Building & pest inspections", "房屋与虫害检查", 600),
        fAmount("adjust", "Rates/strata adjustments", "费用调整（市政费/物业费）", 800)
      ],
      compute: function (v) {
        var duty = nswStampDuty(v.price);
        var gov = 360; // approx transfer + mortgage registration
        var total = duty + gov + v.legal + v.inspections + v.adjust;
        return [
          R("Stamp duty (NSW)", "印花税（新州）", money(duty)),
          R("Government fees (approx.)", "政府费用（约）", money(gov)),
          R("Total buying costs (excl. deposit)", "购房总成本（不含首付）", money(total))
        ];
      }
    },
    {
      id: "loan-repayment",
      title: { en: "Loan Repayment Calculator", zh: "贷款还款计算器" },
      fields: [
        fAmount("loan", "Loan amount", "贷款金额", 800000),
        fRate("rate", "Interest rate", "利率", 6),
        fYears("term", "Loan term", "贷款期限", 30)
      ],
      compute: function (v) {
        var i = v.rate / 100 / 12, n = v.term * 12, m = pmt(v.loan, i, n);
        return [
          R("Monthly repayment", "每月还款", money2(m)),
          R("Fortnightly (half monthly)", "每两周（月供一半）", money2(m / 2)),
          R("Total interest over term", "全期总利息", money(m * n - v.loan)),
          R("Total repaid", "总还款额", money(m * n))
        ];
      }
    },
    {
      id: "how-long-to-repay",
      title: { en: "How Long To Repay Calculator", zh: "还清期限计算器" },
      fields: [
        fAmount("loan", "Loan amount", "贷款金额", 800000),
        fRate("rate", "Interest rate", "利率", 6),
        fAmount("repay", "Monthly repayment", "每月还款", 5500)
      ],
      compute: function (v) {
        var i = v.rate / 100 / 12, n = nper(v.loan, i, v.repay);
        if (!isFinite(n)) return [R("Repayment too low to ever repay the loan (does not cover interest)", "还款额过低，不足以覆盖利息，无法还清贷款", "⚠")];
        return [
          R("Time to repay", "还清所需时间", yearsMonths(n)),
          R("Total interest paid", "支付总利息", money(v.repay * n - v.loan))
        ];
      }
    },
    {
      id: "lump-sum-repayment",
      title: { en: "Lump Sum Repayment Calculator", zh: "一次性额外还款计算器" },
      fields: [
        fAmount("loan", "Current loan balance", "当前贷款余额", 800000),
        fRate("rate", "Interest rate", "利率", 6),
        fYears("term", "Remaining term", "剩余期限", 30),
        fAmount("lump", "Lump sum payment (now)", "一次性还款（现在）", 50000)
      ],
      compute: function (v) {
        var i = v.rate / 100 / 12, n = v.term * 12;
        var m = pmt(v.loan, i, n);
        var nNew = nper(v.loan - v.lump, i, m);
        var interestOld = m * n - v.loan;
        var interestNew = m * nNew - (v.loan - v.lump);
        return [
          R("Time saved", "缩短时间", yearsMonths(n - nNew)),
          R("Interest saved", "节省利息", money(interestOld - interestNew)),
          R("New payoff time", "新的还清时间", yearsMonths(nNew))
        ];
      }
    },
    {
      id: "income-tax",
      title: { en: "Australian Income Tax Calculator", zh: "澳洲个人所得税计算器" },
      note: { en: "2024-25 resident rates + 2% Medicare levy. Offsets (e.g. LITO) not included.", zh: "2024-25 年度居民税率 + 2% 医保税。不含税收抵免（如 LITO）。" },
      fields: [fAmount("inc", "Taxable income (annual)", "应税收入（每年）", 100000)],
      compute: function (v) {
        var tax = auTax(v.inc), medicare = v.inc > 26000 ? v.inc * 0.02 : 0;
        return [
          R("Income tax", "所得税", money(tax)),
          R("Medicare levy (2%)", "医保税（2%）", money(medicare)),
          R("Take-home (annual)", "税后收入（每年）", money(v.inc - tax - medicare)),
          R("Take-home (monthly)", "税后收入（每月）", money((v.inc - tax - medicare) / 12))
        ];
      }
    },
    {
      id: "credit-card",
      title: { en: "Credit Card Calculator", zh: "信用卡还款计算器" },
      fields: [
        fAmount("bal", "Card balance", "信用卡余额", 8000),
        fRate("rate", "Interest rate", "利率", 20),
        fAmount("repay", "Monthly repayment", "每月还款", 300)
      ],
      compute: function (v) {
        var i = v.rate / 100 / 12, n = nper(v.bal, i, v.repay);
        if (!isFinite(n)) return [R("Repayment does not cover monthly interest", "还款额不足以覆盖每月利息", "⚠")];
        return [
          R("Time to pay off", "还清所需时间", yearsMonths(n)),
          R("Total interest", "总利息", money(v.repay * n - v.bal))
        ];
      }
    },
    {
      id: "split-loan",
      title: { en: "Split Loan Calculator", zh: "分割贷款计算器" },
      fields: [
        fAmount("loan", "Total loan amount", "贷款总额", 800000),
        fRate("fixedPct", "Fixed portion", "固定利率部分占比", 50),
        fRate("fixedRate", "Fixed interest rate", "固定利率", 5.8),
        fRate("varRate", "Variable interest rate", "浮动利率", 6.2),
        fYears("term", "Loan term", "贷款期限", 30)
      ],
      compute: function (v) {
        var n = v.term * 12;
        var Pf = v.loan * v.fixedPct / 100, Pv = v.loan - Pf;
        var mf = pmt(Pf, v.fixedRate / 100 / 12, n), mv = pmt(Pv, v.varRate / 100 / 12, n);
        return [
          R("Fixed portion repayment", "固定部分月供", money2(mf)),
          R("Variable portion repayment", "浮动部分月供", money2(mv)),
          R("Combined monthly repayment", "合计每月还款", money2(mf + mv))
        ];
      }
    },
    {
      id: "comparison-rate",
      title: { en: "Comparison Rate Calculator", zh: "比较利率计算器" },
      fields: [
        fAmount("loan", "Loan amount", "贷款金额", 500000),
        fRate("rate", "Advertised interest rate", "广告利率", 6),
        fYears("term", "Loan term", "贷款期限", 25),
        fAmount("upfront", "Upfront fees", "前期费用", 600),
        fAmount("monthlyFee", "Monthly fee", "月费", 10)
      ],
      compute: function (v) {
        var n = v.term * 12;
        var M = pmt(v.loan, v.rate / 100 / 12, n) + v.monthlyFee;
        var net = v.loan - v.upfront;
        // solve monthly i: net = M*(1-(1+i)^-n)/i  (bisection)
        var lo = 1e-7, hi = 0.05, mid;
        for (var k = 0; k < 80; k++) {
          mid = (lo + hi) / 2;
          var pv = M * (1 - Math.pow(1 + mid, -n)) / mid;
          if (pv > net) lo = mid; else hi = mid;
        }
        return [
          R("Comparison rate (approx.)", "比较利率（约）", pct(mid * 12 * 100)),
          R("Monthly repayment incl. fees", "含月费的每月还款", money2(M))
        ];
      }
    },
    {
      id: "reverse-mortgage",
      title: { en: "Reverse Mortgage Calculator", zh: "反向抵押贷款计算器" },
      fields: [
        fAmount("loan", "Amount borrowed", "借款金额", 100000),
        fRate("rate", "Interest rate", "利率", 8),
        fYears("years", "Years until repayment", "距离偿还年数", 15),
        fAmount("home", "Current home value", "当前房屋价值", 1200000),
        fRate("growth", "Home value growth p.a.", "房价年增长率", 3)
      ],
      compute: function (v) {
        var debt = v.loan * Math.pow(1 + v.rate / 100 / 12, v.years * 12);
        var value = v.home * Math.pow(1 + v.growth / 100, v.years);
        return [
          R("Debt after " + v.years + " years", v.years + " 年后的债务", money(debt)),
          R("Projected home value", "预计房屋价值", money(value)),
          R("Projected remaining equity", "预计剩余净值", money(value - debt))
        ];
      }
    },
    {
      id: "term-deposit",
      title: { en: "Term Deposit Calculator", zh: "定期存款计算器" },
      fields: [
        fAmount("dep", "Deposit amount", "存款金额", 100000),
        fRate("rate", "Interest rate p.a.", "年利率", 4.5),
        fYears("years", "Term", "存期", 1)
      ],
      compute: function (v) {
        var interest = v.dep * v.rate / 100 * v.years; // interest at maturity
        return [
          R("Interest at maturity", "到期利息", money2(interest)),
          R("Balance at maturity", "到期总额", money2(v.dep + interest))
        ];
      }
    },
    {
      id: "home-loan-offset",
      title: { en: "Home Loan Offset Calculator", zh: "对冲账户计算器" },
      fields: [
        fAmount("loan", "Loan balance", "贷款余额", 800000),
        fRate("rate", "Interest rate", "利率", 6),
        fYears("term", "Remaining term", "剩余期限", 30),
        fAmount("offset", "Offset account balance", "对冲账户余额", 50000)
      ],
      compute: function (v) {
        var i = v.rate / 100 / 12, n = v.term * 12, M = pmt(v.loan, i, n);
        // simulate with constant offset balance
        var bal = v.loan, months = 0, interestPaid = 0;
        while (bal > 0 && months < 1200) {
          var interest = Math.max(0, bal - v.offset) * i;
          interestPaid += interest;
          bal = bal + interest - M;
          months++;
        }
        var interestNo = M * n - v.loan;
        return [
          R("Interest saved", "节省利息", money(interestNo - interestPaid)),
          R("Time saved", "缩短时间", yearsMonths(n - months)),
          R("New payoff time", "新的还清时间", yearsMonths(months))
        ];
      }
    },
    {
      id: "honeymoon-loan",
      title: { en: "Honeymoon Loan Calculator", zh: "蜜月利率贷款计算器" },
      fields: [
        fAmount("loan", "Loan amount", "贷款金额", 800000),
        fRate("intro", "Intro (honeymoon) rate", "初期优惠利率", 5.2),
        fYears("introYears", "Intro period", "优惠期", 2),
        fRate("revert", "Revert rate", "恢复利率", 6.3),
        fYears("term", "Loan term", "贷款期限", 30)
      ],
      compute: function (v) {
        var n = v.term * 12, n1 = v.introYears * 12;
        var i1 = v.intro / 100 / 12, i2 = v.revert / 100 / 12;
        var m1 = pmt(v.loan, i1, n);
        var bal = v.loan;
        for (var k = 0; k < n1; k++) bal = bal + bal * i1 - m1;
        var m2 = pmt(bal, i2, n - n1);
        return [
          R("Repayment during intro period", "优惠期内月供", money2(m1)),
          R("Repayment after revert", "恢复后月供", money2(m2)),
          R("Balance when intro ends", "优惠期结束时余额", money(bal))
        ];
      }
    },
    {
      id: "leasing",
      title: { en: "Leasing Calculator", zh: "租赁计算器" },
      fields: [
        fAmount("amount", "Amount financed", "融资金额", 50000),
        fRate("rate", "Interest rate", "利率", 7.5),
        fYears("term", "Lease term", "租期", 5),
        fAmount("residual", "Residual (balloon) value", "尾款（残值）", 15000)
      ],
      compute: function (v) {
        var i = v.rate / 100 / 12, n = v.term * 12;
        var M = (v.amount - v.residual * Math.pow(1 + i, -n)) * i / (1 - Math.pow(1 + i, -n));
        return [
          R("Monthly lease payment", "每月租赁付款", money2(M)),
          R("Total payments + residual", "总付款 + 尾款", money(M * n + v.residual))
        ];
      }
    },
    {
      id: "loan-comparison",
      title: { en: "Loan Comparison Calculator", zh: "贷款比较计算器" },
      fields: [
        fAmount("loan", "Loan amount", "贷款金额", 800000),
        fYears("term", "Loan term", "贷款期限", 30),
        fRate("rate1", "Loan 1: interest rate", "贷款 1：利率", 6),
        fAmount("fee1", "Loan 1: monthly fee", "贷款 1：月费", 0),
        fRate("rate2", "Loan 2: interest rate", "贷款 2：利率", 5.85),
        fAmount("fee2", "Loan 2: monthly fee", "贷款 2：月费", 15)
      ],
      compute: function (v) {
        var n = v.term * 12;
        var m1 = pmt(v.loan, v.rate1 / 100 / 12, n) + v.fee1;
        var m2 = pmt(v.loan, v.rate2 / 100 / 12, n) + v.fee2;
        var diff = (m1 - m2) * n;
        var better = m1 === m2 ? "—" : (m1 > m2 ? (LANG === "zh" ? "贷款 2" : "Loan 2") : (LANG === "zh" ? "贷款 1" : "Loan 1"));
        return [
          R("Loan 1 monthly cost", "贷款 1 每月成本", money2(m1)),
          R("Loan 2 monthly cost", "贷款 2 每月成本", money2(m2)),
          R("Cheaper option", "更划算的选项", better),
          R("Total saving over term", "全期总节省", money(Math.abs(diff)))
        ];
      }
    },
    {
      id: "budget-planner",
      title: { en: "Budget Planner", zh: "预算规划器" },
      fields: [
        fAmount("income", "Total net income (monthly)", "净收入合计（每月）", 8000),
        fAmount("housing", "Housing (rent/mortgage)", "住房（房租/房贷）", 2800),
        fAmount("bills", "Utilities & bills", "水电杂费", 500),
        fAmount("food", "Food & groceries", "餐饮食品", 1000),
        fAmount("transport", "Transport", "交通", 400),
        fAmount("other", "Other spending", "其他开支", 800)
      ],
      compute: function (v) {
        var spend = v.housing + v.bills + v.food + v.transport + v.other;
        var left = v.income - spend;
        return [
          R("Total monthly spending", "每月总支出", money(spend)),
          R("Monthly surplus / (shortfall)", "每月盈余 /（缺口）", money(left)),
          R("Surplus as % of income", "盈余占收入比例", v.income > 0 ? pct(left / v.income * 100) : "—")
        ];
      }
    }
  ];

  // ---------- render ---------------------------------------------------------
  var menu = document.createElement("ul");
  menu.className = "calc-menu";
  var panel = document.createElement("div");
  panel.className = "calc-panel";
  var wrap = document.createElement("div");
  wrap.className = "calc-wrap";
  wrap.appendChild(menu); wrap.appendChild(panel);
  $root.appendChild(wrap);

  var disclaimer = document.createElement("p");
  disclaimer.className = "calc-disclaimer";
  disclaimer.textContent = LANG === "zh"
    ? "以上结果仅为估算，不构成金融建议。利率、税率与费用会随时间变化，实际以银行及政府机构为准。"
    : "Results are estimates only and not financial advice. Rates, tax brackets and fees change over time — confirm with your lender and the relevant government authority.";
  $root.appendChild(disclaimer);

  function show(idx) {
    Array.prototype.forEach.call(menu.children, function (li, j) {
      li.classList.toggle("is-active", j === idx);
      li.setAttribute("aria-selected", j === idx ? "true" : "false");
    });
    var c = CALCS[idx];
    panel.innerHTML = "";
    var h = document.createElement("h3");
    h.className = "calc-title";
    h.textContent = T(c.title);
    panel.appendChild(h);
    if (c.note) {
      var note = document.createElement("p");
      note.className = "calc-note";
      note.textContent = T(c.note);
      panel.appendChild(note);
    }
    var form = document.createElement("div");
    form.className = "calc-form";
    var results = document.createElement("dl");
    results.className = "calc-results";

    function recompute() {
      var vals = {};
      c.fields.forEach(function (f) {
        var el = form.querySelector("#calc-" + f.id);
        vals[f.id] = parseFloat(el.value) || 0;
      });
      var out = c.compute(vals);
      results.innerHTML = "";
      out.forEach(function (r) {
        var dt = document.createElement("dt"); dt.textContent = T(r.label);
        var dd = document.createElement("dd"); dd.textContent = r.value;
        results.appendChild(dt); results.appendChild(dd);
      });
    }

    c.fields.forEach(function (f) {
      var row = document.createElement("label");
      row.className = "calc-field";
      var span = document.createElement("span");
      span.textContent = T(f.label) + (f.suffix ? " (" + T(f.suffix) + ")" : "");
      var input = document.createElement("input");
      input.type = "number"; input.id = "calc-" + f.id;
      input.value = f.def; input.step = f.step || 1;
      input.addEventListener("input", recompute);
      row.appendChild(span); row.appendChild(input);
      form.appendChild(row);
    });

    panel.appendChild(form);
    panel.appendChild(results);
    recompute();
  }

  CALCS.forEach(function (c, idx) {
    var li = document.createElement("li");
    li.textContent = T(c.title);
    li.tabIndex = 0;
    li.setAttribute("role", "tab");
    li.addEventListener("click", function () { show(idx); });
    li.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(idx); }
    });
    menu.appendChild(li);
  });

  show(0);
})();
