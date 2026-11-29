/*
 * Google AdSense loader for the public-benefits content pages.
 * When Google issues the publisher ID, enter it below BEFORE site verification
 * and the site-review request. Do not wait for approval to install the code.
 * Auto Ads and consent settings are configured separately in AdSense.
 */
(function () {
  "use strict";
  const publisherId = "";

  if (!/^ca-pub-\d{16}$/.test(publisherId)) return;
  if (document.querySelector("script[data-rm-adsense]")) return;

  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.dataset.rmAdsense = "true";
  script.dataset.adClient = publisherId;
  script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(publisherId);
  document.head.appendChild(script);
})();
