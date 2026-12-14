/* Local stand-in with the same call shapes as the CLM library; replace it with the official library when packaging for CRM. */
(function (root) {
  root.com = root.com || {};
  root.com.veeva = root.com.veeva || {};
  if (root.com.veeva.clm) return;
  root.com.veeva.clm = {
    gotoSlide: function (key, presentation) {
      root.console.log('gotoSlide', key, presentation);
    },
    createRecord: function (object, fields, callback) {
      root.console.log('createRecord', object, fields);
      if (callback) callback({ success: true });
    }
  };
})(window);
