/**
 * Created with WebStorm.
 * User: kimh
 * Date: 3/06/2014
 * Time: 16:37
 */

/* global Phaser, log, i, utils */

// This example uses the Phaser 2.0.4 framework

// Copyright © 2014 John Watson
// Licensed under the terms of the MIT License

(function() {

  'use strict';

  var Config = {

    GRAVITY: 980, // pixels/second/second
    KICK_SPEED: 1200,
    TARGET_VALUE: 1000,
    KICK_RANGE: {
      min: -0.5748342908316793,
      max: -0.1921068425002287
    }

  };


  var PreloadState = function() {};
  PreloadState.prototype = {

    preload: function() {
      game.canvas.width *= window.devicePixelRatio;
      game.canvas.height *= window.devicePixelRatio;
      //this.game.canvas.getContext('2d')
      //  .scale(window.devicePixelRatio, window.devicePixelRatio);

      game.load.atlasJSONHash(
        'sprites','img/sprites.png', 'img/sprites.json'
      );
      game.load.atlasJSONHash(
        'player','img/player.png', 'img/player.json'
      );

      game.stage.smoothed = true;
    },

    create: function() {

      log(this + '::create()');

      // trigger intro scene:
      game.state.start('game');
    },

    toString: function() {
      return 'Preload';
    }

  };

  var GameState = function() {

    this.ballLocked = true;

  };

  // Setup the example
  GameState.prototype = {

    create: function() {

      this.createGround();
      this.createPlayer();
      this.createGameElements();

      // Show FPS
      this.game.time.advancedTiming = true;
      this.fpsText = this.game.add.text(
        20, 20, '', { font: '16px Arial', fill: '#ffffff' }
      );

      // enable gravity:
      game.physics.arcade.gravity.y = Config.GRAVITY;

      this.playIntro();
    },

    createGround: function() {
      // Create some ground:
      var bmp = this.game.add.bitmapData(this.game.width, 20);
      bmp.fill(200, 0, 0, 0);
      this.ground = game.add.sprite(
        0,
        this.game.height - bmp.height,
        bmp
      );
      game.physics.enable(this.ground, Phaser.Physics.ARCADE);
      this.ground.body.allowGravity = false;
      this.ground.body.immovable = true;
    },

    createPlayer: function() {

      this.player = {};
      this.player.group = game.add.group();
      this.player.leftArm = this.player.group.create(
        23, 25, 'player', 'aus_player_3.png'
      );
      this.player.leftArm.anchor.setTo(1,0);
      this.player.rightLeg = this.player.group.create(
        20, 75, 'player', 'aus_player_5.png'
      );
      this.player.rightLeg.anchor.setTo(1,0);
      this.player.torso = this.player.group.create(
        0, 0, 'player', 'aus_player_1.png'
      );
      this.player.head = this.player.group.create(
        22, 34, 'player', 'aus_player_7.png'
      );
      this.player.head.anchor.setTo(0,1);
      this.player.rightArm = this.player.group.create(
        13, 30, 'player', 'aus_player_2.png'
      );
      this.player.rightArm.anchor.setTo(0,0);

      // Position player:
      this.player.group.position.set(
        -30,this.ground.y - this.player.torso.height
      );

      this.player.group.width = this.player.torso.width;
      this.player.group.height = this.player.torso.height;
    },

    createGameElements: function() {

      // Ball:
      this.ball = this.game.add.sprite(
        this.player.group.x + this.player.width + 10, -20,
        'sprites', 'football.png'
      );
      this.ball.anchor.setTo(0.5, 0.5);
      game.physics.enable(this.ball, Phaser.Physics.ARCADE);
      this.ball.events.onOutOfBounds.add(this.onBallOutOfBounds, this);
      this.ball.kill();

      // Targets:
      // ToDo: create target group
      var target, i;
      this.targets = [];
      for(i=0; i<3; i++) {
        target = game.add.sprite(
          game.width, 20 + (80*i), 'sprites', 'chile_target.png'
        );
        game.physics.enable(target, Phaser.Physics.ARCADE);
        target.body.allowGravity = false;
        target.body.immovable = true;
        this.targets[i] = target;
      }

      // Power Gauge:
      // ToDo: create power meter
      var bmp = this.game.add.bitmapData(300,50);
      bmp.fill(200,0,0,1);
      this.powerMeter = game.add.sprite(
        Math.round((this.game.width-bmp.width) *0.5),
        game.height, bmp
      );
    },

    playIntro: function() {
      log(this + '::intro()');

      // show player:
      game.add.tween(this.player.group).to(
        {x: 100}, 500, Phaser.Easing.Bounce.Out, true
      );

      // show targets:
      this.targets.forEach(function(target, idx) {
        game.add.tween(target).to(
          {x: game.width - 100}, 400,
          Phaser.Easing.Bounce.Out, true, 500 + (100*idx)
        );
      }, this);

      // show powerMeter:
      game.add.tween(this.powerMeter).to(
        {y: game.height - 70}, 500, Phaser.Easing.Bounce.Out, true, 1000
      ).onComplete.add(this.reset, this);
    },

    kick: function() {

      // if ball is active, ignore shoot request:
      if(this.ballLocked) return;
      this.ballLocked = true;
      log(this + '::kick()');

      // reset ball properties for kick:
      this.ball.body.allowGravity = true;
      this.ball.checkWorldBounds = true;
      this.ball.revive();

      // animate leg:
      game.add.tween(this.player.rightLeg)
        .to({rotation: Phaser.Math.degToRad(-100)},
            200, Phaser.Easing.Linear.None, true
      ).yoyo(true);

      // set angle of kick:
      // ToDo: Set angle according to power meter
      var angle = Config.KICK_RANGE.min +
        Math.random()*(Config.KICK_RANGE.max-Config.KICK_RANGE.min);

      // add velocity vector to ball to set it moving:
      this.ball.body.velocity.set(
          Math.cos(angle) * Config.KICK_SPEED,
          Math.sin(angle) * Config.KICK_SPEED
      );
    },

    onBallOutOfBounds: function() {
      log(this + '::onBallOutOfBounds() - trigger MISS animation');

      this.ball.kill();
      this.showMissAnim();
    },

    showHitAnim: function() {

      // ToDo: Add HIT animation

      this.reset();
    },

    showMissAnim: function() {

      // ToDo: Add MISS animation

      this.reset();
    },

    reset: function() {
      log(this + '::reset()');

      this.ball.revive();
      this.ball.reset(this.player.group.x + this.player.group.width + 10, -20);
      this.ball.checkWorldBounds = false;
      this.ball.body.allowGravity = false;

      game.add.tween(this.ball)
        .to({y: this.ground.y - this.ball.height * 0.5},
            1000, Phaser.Easing.Bounce.Out, true)
        .onComplete.add(this.onResetComplete,this);
    },

    onResetComplete: function() {
      log(this + '::onResetComplete()');
      this.ballLocked = false;
    },

    toString: function() {
      return 'GameState';
    }

  };

  /*GameState.prototype.drawTrajectory = function() {
    // Clear the bitmap
    this.bitmap.context.clearRect(0, 0, this.game.width, this.game.height);

    // Set fill style to white
    this.bitmap.context.fillStyle = 'rgba(255, 255, 255, 0.5)';

    // Calculate a time offset. This offset is used to alter the starting
    // time of the draw loop so that the dots are offset a little bit each
    // frame. It gives the trajectory a "marching ants" style animation.
    var MARCH_SPEED = 40; // Smaller is faster
    this.timeOffset = this.timeOffset + 1 || 0;
    this.timeOffset = this.timeOffset % MARCH_SPEED;

    *//**
     * Just a variable to make the trajectory match the actual track a
     * little better. The mismatch is probably due to rounding or the physics
     * engine making approximations.
     *//*
    var correctionFactor = 0.99;

    // Draw the trajectory
    // http://en.wikipedia.org/wiki/Trajectory_of_a_projectile#Angle_required_to_hit_coordinate_.28x.2Cy.29
    var theta = -this.player.rotation;
    var x = 0, y = 0, t = this.timeOffset / (1000 * MARCH_SPEED / 60);
    for (t; t < 3; t += 0.03) {
      x = this.KICK_SPEED * t * Math.cos(theta) * correctionFactor;
      y = this.KICK_SPEED * t * Math.sin(theta) * correctionFactor -
        0.5 * this.GRAVITY * t * t;
      this.bitmap.context.fillRect(
        x + this.player.group.x, this.player.group.y - y, 3, 3
      );
      if (y < -15) break;
    }

    this.bitmap.dirty = true;
  };*/

  // Try to get a used explosion from the explosionGroup.
  // If an explosion isn't available, create a new one and add it to the group.
  // Setup new explosions so that they animate and kill themselves when the
  // animation is complete.
  GameState.prototype.getHitEffect = function(x, y) {
    // Get the first dead explosion from the explosionGroup
    var explosion = this.explosionGroup.getFirstDead();

    // If there aren't any available, create a new one
    if (explosion === null) {
      explosion = this.game.add.sprite(0, 0, 'explosion');
      explosion.anchor.setTo(0.5, 0.5);

      // Add an animation for the explosion that kills the sprite when the
      // animation is complete
      var animation = explosion.animations.add('boom', [0, 1, 2, 3], 60, false);
      animation.killOnComplete = true;

      // Add the explosion sprite to the group
      this.explosionGroup.add(explosion);
    }

    // Revive the explosion (set it's alive property to true)
    // You can also define a onRevived event handler in your explosion objects
    // to do stuff when they are revived.
    explosion.revive();

    // Move the explosion to the given coordinates
    explosion.x = x;
    explosion.y = y;

    // Set rotation of the explosion at random for a little variety
    explosion.angle = this.game.rnd.integerInRange(0, 360);

    // Play the animation
    explosion.animations.play('boom');

    // Return the explosion itself in case we want to do anything else with it
    return explosion;
  };


  // The update() method is called every frame
  GameState.prototype.update = function() {
    if (this.game.time.fps !== 0) {
      this.fpsText.setText(this.game.time.fps + ' FPS');
    }

    // Draw the trajectory every frame
    //this.drawTrajectory();

    // Check collisions with targets:
    this.game.physics.arcade.collide(this.ball, this.targetGroup, function(
      ball) {

      // this.showHitAnim();
      // this.reset();

    }, null, this);

    /*this.game.physics.arcade.collide(this.ball, this.ground, function(
      ball) {
      // Create an explosion
      //this.getHitEffect(ball.x, ball.y);

      // Kill the ball
      //this.ball.kill();
    }, null, this);*/

    // Rotate head to watch ball:
    /*this.head.rotation = Math.atan2(
      this.ball.body.velocity.y,
      this.ball.body.velocity.x
    );*/

    // Kick this ball:
    if (this.game.input.activePointer.isDown) {
      this.kick();
    }
  };


  // DEBUG!
  GameState.prototype.render = function() {
    //game.debug.body(this.ball);
    //game.debug.body(this.ground);

    //game.debug.spriteBounds(this.player.torso, 0xCC0000, false);
    //game.debug.spriteBounds(this.player.leftArm, 0xCC0000, false);
    //game.debug.spriteBounds(this.player.rightArm, 0xCC0000, false);
    //game.debug.spriteBounds(this.player.rightLeg, 0xCC0000, false);
    //game.debug.spriteBounds(this.player.head, 0xCC0000, false);

  };



  var game = window.game = new Phaser.Game(900, 250, Phaser.AUTO, 'kicker');
  game.transparent = true;
  game.state.add('preload', PreloadState, false);
  game.state.add('game', GameState, false);

  game.state.start('preload');

})();
