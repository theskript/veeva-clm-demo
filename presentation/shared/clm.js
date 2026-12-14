(function (root) {
  var PRESENTATION = 'LUM_EN_DEMO_2026';
  var SLIDES = ['home', 'mechanism', 'evidence', 'safety'];

  function library() {
    return root.com && root.com.veeva && root.com.veeva.clm ? root.com.veeva.clm : null;
  }

  function slideKey(name) {
    if (SLIDES.indexOf(name) === -1) throw new Error('Unknown slide: ' + name);
    return PRESENTATION + '_' + name + '.zip';
  }

  function track(description) {
    var clm = library();
    if (!clm) return false;
    clm.createRecord('Call_Clickstream_vod__c', { Track_Element_Description_vod__c: description }, function () {});
    return true;
  }

  function go(name) {
    var key = slideKey(name);
    var clm = library();
    if (!clm) return false;
    clm.gotoSlide(key, PRESENTATION);
    return true;
  }

  function bind() {
    var targets = root.document.querySelectorAll('[data-go]');
    Array.prototype.forEach.call(targets, function (el) {
      el.addEventListener('click', function () {
        var name = el.getAttribute('data-go');
        track('Go to ' + name);
        go(name);
      });
    });
    track('View ' + (root.document.body.getAttribute('data-slide') || 'unknown'));
  }

  var api = { PRESENTATION: PRESENTATION, SLIDES: SLIDES, slideKey: slideKey, track: track, go: go, bind: bind };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.clm = api;
    root.document.addEventListener('DOMContentLoaded', bind);
  }
})(typeof window !== 'undefined' ? window : globalThis);
