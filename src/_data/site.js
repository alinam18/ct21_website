// ---------------------------------------------------------------------------
// SINGLE SOURCE OF TRUTH for editable site details.
// Contact details below transcribed from the site footer screenshot.
// ---------------------------------------------------------------------------

export default {
  company: {
    en: "Century 21 Finance and Investment Pty. Ltd.",
    zh: "潮流金融投资有限公司",
  },

  contact: {
    tel: "(02)9267 6047",
    mobile: "0418 795 999",
    whatsapp: "+61 418 795 999",
    email: "info@ct21.com.au",
    address: {
      en: "Suite 508, Level 5, 377-383 Sussex St. Sydney, NSW 2000",
      zh: "Suite 508, Level 5, 377-383 Sussex St. Sydney, NSW 2000",
    },
  },

  social: {
    facebook: "#TODO-facebook-url",
    youtube: "#TODO-youtube-url",
    twitter: "#TODO-twitter-url",
  },

  // Nav per homepage screenshot: Home News Hot Testimony About Us | Contact Us | 中文
  nav: {
    en: {
      items: [
        { label: "Home", url: "/english/" },
        { label: "News", url: "/english/news/" },
        { label: "Hot", url: "/english/hot/" },
        { label: "Testimony", url: "/english/testimony/" },
        { label: "About Us", url: "/english/about/" },
      ],
      contact: { label: "Contact Us", url: "/english/contact/" },
      langToggle: "中文",
      home: "/english/",
    },
    zh: {
      // PENDING: 中文 menu labels need verification from 中文-version screenshots
      items: [
        { label: "首页", url: "/" },
        { label: "新闻", url: "/news/" },
        { label: "热点", url: "/hot/" },
        { label: "客户见证", url: "/testimony/" },
        { label: "关于我们", url: "/about/" },
      ],
      contact: { label: "联系我们", url: "/contact/" },
      langToggle: "EN",
      home: "/",
    },
  },

  footer: {
    searchPlaceholder: { en: "Please", zh: "请输入" },
    headings: {
      search: { en: "Search", zh: "搜索" },
      contact: { en: "Contact", zh: "联系方式" },
      follow: { en: "Follow Us", zh: "关注我们" },
    },
  },
};
