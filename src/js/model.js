/**
 * Created with WebStorm.
 * User: kimh
 * Date: 13/06/2014
 * Time: 15:17
 */

/* global log, Config */

(function() {

  'use strict';

  var GameModel = window.GameModel = function() {};

  GameModel.prototype = {

    init: function() {
      this.reset();
    },

    incrementAttempt: function() {
      this.attempt++;
    },

    incrementScore: function() {
      this.score += Config.TARGET_VALUE;
    },

    isGameComplete: function() {
      return this.attempt === Config.MAX_ATTEMPTS;
    },

    reset: function() {
      this.state = Config.STATE.IDLE;
      this.score = 0;
      this.attempt = 0;
    },

    toString: function() {
      return 'GameModel';
    }
  };

})();