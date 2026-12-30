/*
 * `NativeModules.SongloftAudio` for the Web target.
 *
 * Same contract as `songloft-platform-module.js`: web-core imports this ESM URL in
 * the background worker and calls the default export as a factory. Every method is
 * fire-and-forget on the native side (see `NativeSongloftAudio`), so each one just
 * forwards its arguments to the main thread through `call`, which surfaces there as
 * `lynxView.onNativeModulesCall(name, data, 'SongloftAudio')` — dispatched to the
 * real `HTMLAudioElement` adapter in `audio-host.js`.
 *
 * Playback events (progress / state / error) do NOT come back through this module;
 * `audio-host.js` emits them with `lynxView.sendGlobalEvent`, the standard Lynx
 * event channel that `NativeSongloftAudio` already listens on. So this file only
 * has to carry the worker→main method calls.
 */

var METHODS = [
  'load',
  'play',
  'pause',
  'stop',
  'seek',
  'slowProgressUpdates',
  'setVolume',
  'getVolume',
  'setSpeed',
  'setQueue',
  'next',
  'previous',
  'setRepeatMode',
  'setShuffle',
  'setFavorite',
  'setEqualizerEnabled',
  'setEqualizerBand',
  'updateNotificationLyric',
  'updateNotificationLyricWithLayout',
  'dispose',
]

export default function (_nativeModules, call) {
  var module = {}
  module.updatePluginMedia = function (json, callback) {
    call('updatePluginMedia', [json]).then(function (error) { callback(error) },
      function () { callback('media session unavailable') })
  }
  module.getSourceLoadVersion = function (callback) {
    call('getSourceLoadVersion', []).then(function (version) { callback(version) }, function () { callback(0) })
  }
  module.getPluginEqualizerAvailable = function (callback) {
    call('getPluginEqualizerAvailable', []).then(
      function (available) { callback(available === true) },
      function () { callback(false) },
    )
  }
  module.setPluginEqualizer = function (profile, callback) {
    call('setPluginEqualizer', [profile]).then(
      function (applied) { callback(applied === true) },
      function () { callback(false) },
    )
  }
  module.getPluginAudioEffects = function (callback) {
    call('getPluginAudioEffects', []).then(callback, function () { callback(0) })
  }
  module.setPluginAudioEffects = function (profile, callback) {
    call('setPluginAudioEffects', [profile]).then(
      function (applied) { callback(applied === true) },
      function () { callback(false) },
    )
  }
  for (var i = 0; i < METHODS.length; i++) {
    (function (name) {
      module[name] = function () {
        // `arguments` is the exact arg list the native method expects; relay it
        // positionally so `load(url, opts)` / `setEqualizerBand(index, gain)` etc.
        // arrive unchanged.
        void call(name, Array.prototype.slice.call(arguments))
      }
    })(METHODS[i])
  }
  return module
}
