/**
 * Created with WebStorm.
 * User: kimh
 * Date: 18/06/2014
 * Time: 14:57
 */

/* global Phaser, Config, log */

(function() {

  'use strict';

  var Player = window.Player = function(game) {
    this.game = game;
    Phaser.Group.call(this, game);
  };
  Player.prototype = Object.create(Phaser.Group.prototype);
  Player.prototype.constructor = Player;

  Player.prototype.init = function(x, y) {
    this.render();
    this.position.setTo(x, y);
  };

  Player.prototype.render = function() {

    this.sprite = this.create(0, 0, 'sprites', 'player_0.png');
    this.sprite.position.setTo(
      -125, this.ground.y - this.player.height + 2
    );

    this.player.animations.add(
      'idle', ['player_0.png'], 8, false, false
    );
    this.player.animations.add(
      'kick',
      ['player_0.png', 'player_7.png', 'player_8.png', 'player_9.png'],
      24, false, false);
    this.player.animations.add(
      'return', [
        'player_9.png', 'player_8.png', 'player_7.png', 'player_0.png'
      ], 24, false, false
    );

    // set initial frame:
    this.player.animations.play('idle');
  };

  Player.prototype.toString = function() {
    return 'Player';
  };


})();
