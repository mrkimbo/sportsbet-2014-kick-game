/**
 * Created with WebStorm.
 * User: kimh
 * Date: 18/06/2014
 * Time: 14:59
 */

/* global Phaser, Config, log */

(function() {

  'use strict';

  var PowerMeter = window.PowerMeter = function() {};
  PowerMeter.prototype = {

    init: function(game) {
      this.game = game;
      this.render();
    },

    render: function() {

    },

    toString: function() {
      return 'PowerMeter';
    }

  };

})();
