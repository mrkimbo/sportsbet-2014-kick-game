/**
 * Created with WebStorm.
 * User: kimh
 * Date: 18/06/2014
 * Time: 16:13
 */

(function() {
  'use strict';

  window.Config = {

    GRAVITY: 980, // pixels/second/second
    KICK_SPEED: 1200,
    TARGET_VALUE: 1000,
    POWER_BAR_SPEED: 800,

    ALLOW_RETINA: false,
    USE_RETINA: false,
    FONTS_LOADED: false,

    SCORE: 0,
    MAX_ATTEMPTS: 3,

    KICK_RANGE: {
      min: Phaser.Math.degToRad(-5),
      max: Phaser.Math.degToRad(-38)
    },

    RESULT: {
      HIT: 'hit',
      MISS: 'miss'
    },

    STATE: {
      INTRO: 'GameState:Intro',
      IDLE: 'GameState:Idle',
      POWER: 'GameState:Power',
      KICK: 'GameState:Kick',
      RESULT: 'GameState:Results',
      RESET: 'GameState:Reset'
    }
  };

})();
