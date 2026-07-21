/* CT21 loan calculators — self-contained, bilingual (en/zh), no dependencies.
   Estimates only — not financial advice. NSW duty brackets & AU tax rates
   are 2024–25 figures; review annually. */
(function () {
  "use strict";

  var fmt0 = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
  var fmt2 = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function money(v) { return fmt0.format(Math.round(v)); }
  function money2(v) { return fmt2.format(v); }
  function pct(v) { return v.toFixed(2) + "%"; }
  function yrs(months, lang) {
    if (!isFinite(months) || months <= 0) return "—";
    var y = Math.floor(months / 12), m = Math.round(months % 12);
    if (m === 12) { y += 1; m = 0; }
    return lang === "zh" ? y + " 年 " + m + " 个月" : y + " yrs " + m + " mths";
  }
  function pmt(P, annual, years, perYear) {
    perYear = perYear || 12;
    var r = annual / 100 / perYear, n = years * perYear;
    if (r === 0) return P / n;
    return P * r / (1 - Math.pow(1 + r, -n));
  }
  function balAfter(P, annual, years, monthsPaid) {
    var r = annual / 100 / 12, M = pmt(P, annual, years), b = P;
    for (var i = 0; i < monthsPaid; i++) b = b * (1 + r) - M;
    return b;
  }

  // NSW transfer (stamp) duty, 2024–25 indexed brackets. Estimate only.
  function nswDuty(v) {
    var b = [
      [0, 17530, 0, 0.0125],
      [17530, 35059, 219, 0.015],
      [35059, 93491, 482, 0.0175],
      [93491, 350596, 1504, 0.035],
      [350596, 1168655, 10503, 0.045],
      [1168655, 3505965, 47315, 0.055],
      [3505965, Infinity, 175867, 0.07]
    ];
    for (var i = 0; i < b.length; i++)
      if (v <= b[i][1]) return Math.max(20, b[i][2] + (v - b[i][0]) * b[i][3]);
    return 0;
  }

  // Australian resident income tax 2024–25 + LITO + 2% Medicare. Estimate only.
  function auTax(inc) {
    var t = 0;
    if (inc > 190000) t = 51638 + (inc - 190000) * 0.45;
    else if (inc > 135000) t = 31288 + (inc - 135000) * 0.37;
    else if (inc > 45000) t = 4288 + (inc - 45000) * 0.30;
    else if (inc > 18200) t = (inc - 18200) * 0.16;
    var lito = 0;
    if (inc <= 37500) lito = 700;
    else if (inc <= 45000) lito = 700 - 0.05 * (inc - 37500);
    else if (inc <= 66667) lito = 325 - 0.015 * (inc - 45000);
    t = Math.max(0, t - lito);
    var medicare = inc > 26000 ? inc * 0.02 : 0;
    return { tax: t, medicare: medicare, total: t + medicare };
  }

  function L(en, zh) { return { en: en, zh: zh }; }
  var F = {
    money: function (id, lbl, def) { return { id: id, label: lbl, type: "money", def: def }; },
    pc: function (id, lbl, def) { return { id: id, label: lbl, type: "percent", def: def }; },
    num: function (id, lbl, def) { return { id: id, label: lbl, type: "number", def: def }; },
    sel: function (id, lbl, opts, def) { return { id: id, label: lbl, type: "select", opts: opts, def: def }; }
  };

  var CALCS = [
    {
      id: "borrowing-power", name: L("Borrowing Power Calculator", "借贷能力计算器"),
      fields: [
        F.money("inc", L("Net salary (monthly)", "税后工资（每月）"), 5000),
        F.money("inc2", L("Net salary 2 (monthly)", "税后工资 2（每月）"), 0),
        F.money("oth", L("Other net income (monthly)", "其他税后收入（每月）"), 0),
        F.money("liv", L("Living expenses (annually)", "生活开支（每年）"), 26328),
        F.money("car", L("Car loan payment (monthly)", "车贷还款（每月）"), 300),
        F.money("op", L("Other payments (monthly)", "其他还款（每月）"), 0),
        F.money("cc", L("Total credit card limits", "信用卡总额度"), 5000),
        F.pc("rate", L("Interest Rate", "利率"), 6),
        F.num("term", L("Loan term (years)", "贷款期限（年）"), 30)
      ],
      compute: function (v, lang) {
        var surplus = v.inc + v.inc2 + v.oth - v.liv / 12 - v.car - v.op - v.cc * 0.038;
        var rb = (v.rate + 3) / 100 / 12, n = v.term * 12; // +3% assessment buffer
        var cap = surplus > 0 ? surplus * (1 - Math.pow(1 + rb, -n)) / rb : 0;
        return [
          [L("Monthly surplus income", "每月盈余收入"), money(surplus)],
          [L("Estimated borrowing power", "预估借贷能力"), money(cap)],
          [L("(assessed at rate + 3% buffer)", "（按利率 +3% 压力测试评估）"), ""]
        ];
      }
    },
    {
      id: "stamp-duty", name: L("Stamp Duty Calculator", "印花税计算器"),
      fields: [F.money("price", L("Property price (NSW)", "房产价格（新州）"), 1000000)],
      compute: function (v) {
        return [
          [L("Estimated NSW transfer duty", "预估新州印花税"), money(nswDuty(v.price))],
          [L("(2024–25 brackets, standard rate — concessions not included)", "（2024–25 税率，未含优惠减免）"), ""]
        ];
      }
    },
    {
      id: "selling-cost", name: L("Property Selling Cost Calculator", "卖房成本计算器"),
      fields: [
        F.money("price", L("Sale price", "售价"), 1000000),
        F.pc("agent", L("Agent commission", "中介佣金"), 2),
        F.money("mkt", L("Marketing costs", "营销费用"), 2000),
        F.money("legal", L("Legal / conveyancing", "法律/过户费"), 1500),
        F.money("oth", L("Other costs", "其他费用"), 0)
      ],
      compute: function (v) {
        var total = v.price * v.agent / 100 + v.mkt + v.legal + v.oth;
        return [
          [L("Agent commission", "中介佣金"), money(v.price * v.agent / 100)],
          [L("Total selling costs", "卖房总成本"), money(total)],
          [L("Net proceeds", "净所得"), money(v.price - total)]
        ];
      }
    },
    {
      id: "buying-cost", name: L("Property Buying Cost Calculator", "买房成本计算器"),
      fields: [
        F.money("price", L("Purchase price (NSW)", "购买价格（新州）"), 1000000),
        F.money("legal", L("Legal / conveyancing", "法律/过户费"), 1800),
        F.money("insp", L("Building & pest inspections", "房屋与虫害检查"), 600),
        F.money("app", L("Loan application fee", "贷款申请费"), 600),
        F.money("oth", L("Other costs", "其他费用"), 0)
      ],
      compute: function (v) {
        var duty = nswDuty(v.price);
        return [
          [L("Estimated stamp duty", "预估印花税"), money(duty)],
          [L("Total buying costs (excl. deposit)", "购房总成本（不含首付）"), money(duty + v.legal + v.insp + v.app + v.oth)]
        ];
      }
    },
    {
      id: "loan-repayment", name: L("Loan Repayment Calculator", "贷款还款计算器"),
      fields: [
        F.money("amt", L("Loan amount", "贷款金额"), 800000),
        F.pc("rate", L("Interest rate", "利率"), 6),
        F.num("term", L("Loan term (years)", "贷款期限（年）"), 30),
        F.sel("freq", L("Repayment frequency", "还款频率"),
          [["12", L("Monthly", "每月")], ["26", L("Fortnightly", "每两周")], ["52", L("Weekly", "每周")]], "12")
      ],
      compute: function (v, lang) {
        var f = parseInt(v.freq, 10), p = pmt(v.amt, v.rate, v.term, f);
        return [
          [L("Repayment", "每期还款"), money2(p)],
          [L("Total interest over term", "总利息"), money(p * f * v.term - v.amt)],
          [L("Total repaid", "总还款额"), money(p * f * v.term)]
        ];
      }
    },
    {
      id: "how-long", name: L("How Long To Repay Calculator", "还清年限计算器"),
      fields: [
        F.money("amt", L("Loan amount", "贷款金额"), 800000),
        F.pc("rate", L("Interest rate", "利率"), 6),
        F.money("rep", L("Monthly repayment", "每月还款"), 5500)
      ],
      compute: function (v, lang) {
        var r = v.rate / 100 / 12;
        if (v.rep <= v.amt * r) return [[L("Repayment too low — it does not cover interest", "还款额过低——不足以覆盖利息"), ""]];
        var n = -Math.log(1 - v.amt * r / v.rep) / Math.log(1 + r);
        return [
          [L("Time to repay", "还清所需时间"), yrs(n, lang)],
          [L("Total interest", "总利息"), money(v.rep * n - v.amt)]
        ];
      }
    },
    {
      id: "lump-sum", name: L("Lump Sum Repayment Calculator", "一次性额外还款计算器"),
      fields: [
        F.money("amt", L("Loan amount", "贷款金额"), 800000),
        F.pc("rate", L("Interest rate", "利率"), 6),
        F.num("term", L("Loan term (years)", "贷款期限（年）"), 30),
        F.money("lump", L("Lump sum payment", "一次性还款额"), 50000),
        F.num("when", L("Paid in year", "第几年支付"), 3)
      ],
      compute: function (v, lang) {
        var r = v.rate / 100 / 12, M = pmt(v.amt, v.rate, v.term);
        var base = M * v.term * 12 - v.amt;
        var b = v.amt, months = 0, interest = 0;
        while (b > 0 && months < 1200) {
          var i = b * r; interest += i; b += i - M;
          months++;
          if (months === Math.round(v.when * 12)) b -= v.lump;
        }
        interest += Math.min(0, b); // credit final overpayment
        return [
          [L("New time to repay", "新的还清时间"), yrs(months, lang)],
          [L("Interest saved", "节省的利息"), money(Math.max(0, base - interest))],
          [L("Time saved", "节省的时间"), yrs(v.term * 12 - months, lang)]
        ];
      }
    },
    {
      id: "income-tax", name: L("Australian Income Tax Calculator", "澳洲个人所得税计算器"),
      fields: [F.money("inc", L("Taxable income (annually)", "应税收入（每年）"), 90000)],
      compute: function (v) {
        var t = auTax(v.inc);
        return [
          [L("Income tax (incl. offsets)", "所得税（含抵扣）"), money(t.tax)],
          [L("Medicare levy (2%)", "医保税（2%）"), money(t.medicare)],
          [L("Net income", "税后收入"), money(v.inc - t.total)],
          [L("(2024–25 resident rates — estimate only)", "（2024–25 税务居民税率——仅供估算）"), ""]
        ];
      }
    },
    {
      id: "credit-card", name: L("Credit Card Calculator", "信用卡计算器"),
      fields: [
        F.money("bal", L("Card balance", "卡内欠款"), 8000),
        F.pc("rate", L("Interest rate", "利率"), 19.99),
        F.money("rep", L("Monthly repayment", "每月还款"), 300)
      ],
      compute: function (v, lang) {
        var r = v.rate / 100 / 12;
        if (v.rep <= v.bal * r) return [[L("Repayment too low — it does not cover interest", "还款额过低——不足以覆盖利息"), ""]];
        var n = -Math.log(1 - v.bal * r / v.rep) / Math.log(1 + r);
        return [
          [L("Time to pay off", "还清所需时间"), yrs(n, lang)],
          [L("Total interest", "总利息"), money(v.rep * n - v.bal)]
        ];
      }
    },
    {
      id: "split-loan", name: L("Split Loan Calculator", "分割贷款计算器"),
      fields: [
        F.money("amt", L("Loan amount", "贷款金额"), 800000),
        F.pc("fixPc", L("Fixed portion", "固定利率部分"), 50),
        F.pc("fixRate", L("Fixed rate", "固定利率"), 5.8),
        F.pc("varRate", L("Variable rate", "浮动利率"), 6.2),
        F.num("term", L("Loan term (years)", "贷款期限（年）"), 30)
      ],
      compute: function (v) {
        var fp = v.amt * v.fixPc / 100, vp = v.amt - fp;
        var m1 = pmt(fp, v.fixRate, v.term), m2 = pmt(vp, v.varRate, v.term);
        return [
          [L("Fixed portion repayment", "固定部分每月还款"), money2(m1)],
          [L("Variable portion repayment", "浮动部分每月还款"), money2(m2)],
          [L("Combined monthly repayment", "合计每月还款"), money2(m1 + m2)]
        ];
      }
    },
    {
      id: "comparison-rate", name: L("Comparison Rate Calculator", "比较利率计算器"),
      fields: [
        F.money("amt", L("Loan amount", "贷款金额"), 500000),
        F.pc("rate", L("Advertised rate", "标称利率"), 6),
        F.num("term", L("Loan term (years)", "贷款期限（年）"), 25),
        F.money("up", L("Upfront fees", "前期费用"), 800),
        F.money("ann", L("Annual fee", "年费"), 300)
      ],
      compute: function (v) {
        var n = v.term * 12, pay = pmt(v.amt, v.rate, v.term) + v.ann / 12, net = v.amt - v.up;
        var lo = 1e-7, hi = 0.05;
        function f(i) { return net - pay * (1 - Math.pow(1 + i, -n)) / i; }
        for (var k = 0; k < 80; k++) { var mid = (lo + hi) / 2; (f(mid) > 0 ? lo = mid : hi = mid); }
        return [[L("Comparison rate", "比较利率"), pct(((lo + hi) / 2) * 12 * 100)]];
      }
    },
    {
      id: "reverse-mortgage", name: L("Reverse Mortgage Calculator", "反向抵押贷款计算器"),
      fields: [
        F.money("home", L("Home value", "房产价值"), 1200000),
        F.money("loan", L("Loan amount", "贷款金额"), 200000),
        F.pc("rate", L("Interest rate", "利率"), 8),
        F.pc("growth", L("Home value growth p.a.", "房产年增值率"), 3),
        F.num("years", L("Years", "年数"), 15)
      ],
      compute: function (v) {
        var debt = v.loan * Math.pow(1 + v.rate / 100, v.years);
        var val = v.home * Math.pow(1 + v.growth / 100, v.years);
        return [
          [L("Debt after period", "期末债务"), money(debt)],
          [L("Estimated home value", "预估房产价值"), money(val)],
          [L("Remaining equity", "剩余净值"), money(Math.max(0, val - debt))]
        ];
      }
    },
    {
      id: "term-deposit", name: L("Term Deposit Calculator", "定期存款计算器"),
      fields: [
        F.money("amt", L("Deposit amount", "存款金额"), 100000),
        F.pc("rate", L("Interest rate", "利率"), 4.5),
        F.num("years", L("Term (years)", "期限（年）"), 2),
        F.sel("comp", L("Interest paid", "计息方式"),
          [["1", L("Annually", "每年")], ["12", L("Monthly", "每月")], ["0", L("At maturity (simple)", "到期一次性（单利）")]], "1")
      ],
      compute: function (v) {
        var c = parseInt(v.comp, 10), end;
        end = c === 0 ? v.amt * (1 + v.rate / 100 * v.years)
                      : v.amt * Math.pow(1 + v.rate / 100 / c, c * v.years);
        return [
          [L("Balance at maturity", "到期余额"), money2(end)],
          [L("Interest earned", "利息收入"), money2(end - v.amt)]
        ];
      }
    },
    {
      id: "offset", name: L("Home Loan Offset Calculator", "对冲账户计算器"),
      fields: [
        F.money("amt", L("Loan amount", "贷款金额"), 800000),
        F.pc("rate", L("Interest rate", "利率"), 6),
        F.num("term", L("Loan term (years)", "贷款期限（年）"), 30),
        F.money("off", L("Offset balance", "对冲账户余额"), 50000)
      ],
      compute: function (v, lang) {
        var r = v.rate / 100 / 12, M = pmt(v.amt, v.rate, v.term);
        var base = M * v.term * 12 - v.amt;
        var b = v.amt, months = 0, interest = 0;
        while (b > 0 && months < 1200) {
          var i = Math.max(0, b - v.off) * r; interest += i; b += i - M; months++;
        }
        interest += Math.min(0, b);
        return [
          [L("Interest saved", "节省的利息"), money(Math.max(0, base - interest))],
          [L("Time saved", "节省的时间"), yrs(v.term * 12 - months, lang)]
        ];
      }
    },
    {
      id: "honeymoon", name: L("Honeymoon Loan Calculator", "蜜月利率贷款计算器"),
      fields: [
        F.money("amt", L("Loan amount", "贷款金额"), 800000),
        F.pc("intro", L("Intro rate", "初始优惠利率"), 5.2),
        F.num("introYrs", L("Intro period (years)", "优惠期（年）"), 2),
        F.pc("revert", L("Revert rate", "恢复利率"), 6.3),
        F.num("term", L("Loan term (years)", "贷款期限（年）"), 30)
      ],
      compute: function (v) {
        var m1 = pmt(v.amt, v.intro, v.term);
        var b = v.amt, r1 = v.intro / 100 / 12;
        for (var i = 0; i < v.introYrs * 12; i++) b = b * (1 + r1) - m1;
        var m2 = pmt(b, v.revert, v.term - v.introYrs);
        var total = m1 * v.introYrs * 12 + m2 * (v.term - v.introYrs) * 12 - v.amt;
        var flat = pmt(v.amt, v.revert, v.term) * v.term * 12 - v.amt;
        return [
          [L("Repayment during intro period", "优惠期每月还款"), money2(m1)],
          [L("Repayment after revert", "恢复后每月还款"), money2(m2)],
          [L("Interest saved vs. standard rate", "相比标准利率节省的利息"), money(Math.max(0, flat - total))]
        ];
      }
    },
    {
      id: "leasing", name: L("Leasing Calculator", "租赁计算器"),
      fields: [
        F.money("cost", L("Asset cost", "资产价格"), 60000),
        F.pc("res", L("Residual (balloon)", "尾款比例"), 30),
        F.pc("rate", L("Interest rate", "利率"), 7.5),
        F.num("months", L("Term (months)", "期限（月）"), 48)
      ],
      compute: function (v) {
        var r = v.rate / 100 / 12, res = v.cost * v.res / 100;
        var p = (v.cost - res * Math.pow(1 + r, -v.months)) * r / (1 - Math.pow(1 + r, -v.months));
        return [
          [L("Monthly lease payment", "每月租金"), money2(p)],
          [L("Residual due at end", "期末尾款"), money(res)],
          [L("Total cost (payments + residual)", "总成本（租金+尾款）"), money(p * v.months + res)]
        ];
      }
    },
    {
      id: "loan-comparison", name: L("Loan Comparison Calculator", "贷款对比计算器"),
      fields: [
        F.money("amt", L("Loan amount", "贷款金额"), 800000),
        F.num("term", L("Loan term (years)", "贷款期限（年）"), 30),
        F.pc("rA", L("Loan A: rate", "贷款 A：利率"), 6),
        F.money("fA", L("Loan A: annual fee", "贷款 A：年费"), 300),
        F.pc("rB", L("Loan B: rate", "贷款 B：利率"), 5.85),
        F.money("fB", L("Loan B: annual fee", "贷款 B：年费"), 400)
      ],
      compute: function (v, lang) {
        var a = pmt(v.amt, v.rA, v.term), b = pmt(v.amt, v.rB, v.term);
        var tA = a * v.term * 12 + v.fA * v.term, tB = b * v.term * 12 + v.fB * v.term;
        var better = tA < tB ? "A" : "B";
        return [
          [L("Loan A: monthly repayment", "贷款 A：每月还款"), money2(a)],
          [L("Loan B: monthly repayment", "贷款 B：每月还款"), money2(b)],
          [L("Loan A: total cost", "贷款 A：总成本"), money(tA)],
          [L("Loan B: total cost", "贷款 B：总成本"), money(tB)],
          [L("Cheaper overall", "总成本更低"), (lang === "zh" ? "贷款 " : "Loan ") + better + " (" + money(Math.abs(tA - tB)) + ")"]
        ];
      }
    },
    {
      id: "budget", name: L("Budget Planner", "预算规划器"),
      fields: [
        F.money("inc", L("Net income (monthly)", "税后收入（每月）"), 8000),
        F.money("housing", L("Housing / rent / mortgage", "住房/房租/房贷"), 2800),
        F.money("util", L("Utilities & phone", "水电煤/通讯"), 350),
        F.money("food", L("Food & groceries", "餐饮/日用"), 1000),
        F.money("trans", L("Transport", "交通"), 400),
        F.money("ins", L("Insurance", "保险"), 250),
        F.money("ent", L("Entertainment", "娱乐"), 400),
        F.money("oth", L("Other expenses", "其他开支"), 300)
      ],
      compute: function (v) {
        var exp = v.housing + v.util + v.food + v.trans + v.ins + v.ent + v.oth;
        var s = v.inc - exp;
        return [
          [L("Total monthly expenses", "每月总开支"), money(exp)],
          [L("Monthly surplus", "每月盈余"), money(s)],
          [L("Savings rate", "储蓄率"), v.inc > 0 ? pct(s / v.inc * 100) : "—"]
        ];
      }
    }
  ];

  function build(root) {
    var lang = root.getAttribute("data-lang") === "zh" ? "zh" : "en";
    var menu = document.createElement("ul");
    menu.className = "calc-menu";
    var panel = document.createElement("div");
    panel.className = "calc-panel";
    var wrap = document.createElement("div");
    wrap.className = "calc-wrap";
    wrap.appendChild(menu); wrap.appendChild(panel);
    root.appendChild(wrap);

    var note = document.createElement("p");
    note.className = "calc-disclaimer";
    note.textContent = lang === "zh"
      ? "以上结果仅为估算，不构成任何财务建议。实际数字以贷款机构评估为准。"
      : "Results are estimates only and do not constitute financial advice. Actual figures are subject to lender assessment.";
    root.appendChild(note);

    CALCS.forEach(function (c, idx) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "calc-menu-btn"; btn.textContent = c.name[lang];
      btn.addEventListener("click", function () { show(idx); });
      li.appendChild(btn); menu.appendChild(li);
    });

    function show(idx) {
      var c = CALCS[idx];
      Array.prototype.forEach.call(menu.children, function (li, i) {
        li.classList.toggle("is-active", i === idx);
      });
      panel.innerHTML = "";
      var h = document.createElement("h3");
      h.className = "calc-title"; h.textContent = c.name[lang];
      panel.appendChild(h);
      var form = document.createElement("div"); form.className = "calc-form";
      var inputs = {};
      c.fields.forEach(function (f) {
        var lab = document.createElement("label");
        lab.className = "calc-field";
        var span = document.createElement("span"); span.textContent = f.label[lang];
        lab.appendChild(span);
        var el;
        if (f.type === "select") {
          el = document.createElement("select");
          f.opts.forEach(function (o) {
            var op = document.createElement("option");
            op.value = o[0]; op.textContent = o[1][lang];
            el.appendChild(op);
          });
          el.value = f.def;
        } else {
          el = document.createElement("input");
          el.type = "number"; el.step = "any"; el.value = f.def;
          if (f.type === "percent") el.setAttribute("aria-label", f.label[lang] + " (%)");
        }
        el.addEventListener("input", recalc);
        el.addEventListener("change", recalc);
        inputs[f.id] = el;
        lab.appendChild(el);
        form.appendChild(lab);
      });
      panel.appendChild(form);
      var out = document.createElement("dl"); out.className = "calc-results";
      panel.appendChild(out);

      function recalc() {
        var v = {};
        c.fields.forEach(function (f) {
          v[f.id] = f.type === "select" ? inputs[f.id].value : parseFloat(inputs[f.id].value) || 0;
        });
        var rows;
        try { rows = c.compute(v, lang); } catch (e) { rows = [[L("Error", "错误"), ""]]; }
        out.innerHTML = "";
        rows.forEach(function (row) {
          var dt = document.createElement("dt"); dt.textContent = row[0][lang];
          var dd = document.createElement("dd"); dd.textContent = row[1];
          out.appendChild(dt); out.appendChild(dd);
        });
      }
      recalc();
    }
    show(0);
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".calc-app").forEach(build);
  });
})();
