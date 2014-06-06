/**
 * Created with WebStorm.
 * User: kimh
 * Date: 3/06/2014
 * Time: 16:37
 */

/* global Phaser, log */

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
      min: Phaser.Math.degToRad(-5),
      max: Phaser.Math.degToRad(-38)
    },
    STATE: {
      INTRO: 'GameState:Intro',
      IDLE: 'GameState:Idle',
      POWER: 'GameState:Power',
      KICK: 'GameState:Kick',
      RESET: 'GameState:Reset'
    }

  };


  var PreloadState = function() {};
  PreloadState.prototype = {

    preload: function() {
      game.load.atlasJSONHash(
        'sprites','img/sprites.png', 'img/sprites.json'
      );
      game.load.atlasJSONHash(
        'stars','img/star_sprite.png', 'img/star_sprite.json'
      );
      game.load.atlasJSONHash(
        'player','img/player.png', 'img/player.json'
      );

      game.stage.smoothed = true;
    },

    create: function() {

      log(this + '::create()');

      this.initStage();

      // trigger intro scene:
      game.state.start('game');
    },

    initStage: function() {
      //game.canvas.width *= window.devicePixelRatio;
      //game.canvas.height *= window.devicePixelRatio;
      //this.game.canvas.getContext('2d')
      //  .scale(window.devicePixelRatio, window.devicePixelRatio);
    },

    toString: function() {
      return 'Preload';
    }

  };

  var GameState = function() {

    this.score      = 0;
    this.powerTween = null;
    this.gameState  = Config.STATE.INTRO;
  };

  // -------------------------- GAME BUILD SECTION -------------------------- //
  GameState.prototype = {

    create: function() {

      this.createGround();
      this.createPlayer();
      this.createGameElements();

      this.addListeners();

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

      // ToDo: Finalise player elements and positioning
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

      // ScoreBoard:
      this.scoreBoard = game.add.group();
      var bg = game.add.graphics(0, 0);
      bg.lineStyle();
      bg.beginFill(0x000000);
      bg.drawRect(0, 0, 100, 20);
      bg.endFill();
      this.scoreBoard.bg = this.scoreBoard.add(bg);

      var style = { font: '16px Open Sans', fill: '#FFFFFF' };
      this.scoreBoard.label = this.scoreBoard.add(
        game.add.text(4, 0, '0', style)
      );
      this.scoreBoard.position.setTo(15, 15);

      // Ball:
      this.ball = this.game.add.sprite(
        this.player.group.x + this.player.width + 10, -20,
        'sprites', 'football.png'
      );
      this.ball.anchor.setTo(0.5, 0.5);
      game.physics.enable(this.ball, Phaser.Physics.ARCADE);
      this.ball.body.setSize(
        this.ball.width * 0.5,
        this.ball.height * 0.5
      );
      this.ball.events.onOutOfBounds.add(this.onBallOutOfBounds, this);
      this.ball.kill();

      // Targets:
      this.targetGroup = game.add.group();
      this.targetGroup.enableBody = true;
      this.targetGroup.physicsBodyType = Phaser.Physics.ARCADE;
      var target, names = ['target_low', 'target_mid', 'target_top'];
      while(names.length) {
        target = this.targetGroup.create(
          0, 80*(names.length-1), 'sprites', names.shift().toString() + '.png'
        );
        target.anchor.setTo(0.5, 0.5);
        // reduce size of physics body to make it harder to hit:
        target.body.setSize(5, target.height * 0.5, 0, 0);
        target.body.allowGravity = false;
        target.body.immovable = true;
        target.scale.x = 0;
      }
      this.targetGroup.position.setTo(this.game.width - 60, 45);

      // Power Gauge:
      this.powerMeter = game.add.group();
      this.powerMeter.bg = this.powerMeter.create(
        0, 0, 'sprites', 'power_meter.png'
      );
      this.powerMeter.bar = this.powerMeter.create(
        12, 4, 'sprites', 'gradient.png'
      );
      this.powerMeter.button = this.powerMeter.create(
        0, -15, 'sprites', 'button.png'
      );
      this.powerMeter.button.anchor.setTo(0.5, 0);
      this.powerMeter.x = Math.round(
          (game.width-this.powerMeter.bg.width) * 0.5
      ) + 20;
      this.powerMeter.y = game.height + 15;

      var mask = game.add.graphics(0, 0);
      mask.beginFill(0xCC0000);
      mask.drawRect(
        this.powerMeter.bar.x,
        this.powerMeter.bar.y,
        this.powerMeter.bar.width,
        this.powerMeter.bar.height
      );
      mask.endFill();
      this.powerMeter.add(mask);
      this.powerMeter.bar.mask = mask;
      this.powerMeter.bar.mask.scale.x = 0;

      // ToDo: Add Power-Meter Labels

      // Win/Lose Dude:
      this.dude = game.add.group();
      this.dude.body = this.dude.create(
        0, 0, 'sprites', 'dude.png'
      );
      this.dude.visible = false;

      // dummy win/lose messages:
      this.message = game.add.group();


      // Hit sprite:
      this.hitAnim = game.add.group();
      this.hitAnim.stars = this.hitAnim.create(0, -20, 'stars', 'star1.png');
      this.hitAnim.stars.anchor.setTo(0.5, 0.27);
      this.hitAnim.stars.animations.add(
        'burst', ['star1.png', 'star2.png', 'empty.png'],
        15, false, false
      );
      this.hitAnim.label = this.hitAnim.create(
        0, 0, 'sprites', 'made.png'
      );
      this.hitAnim.label.anchor.setTo(0.5, 0.5);
      this.hitAnim.visible = false;
    },

    addListeners: function() {
      // wire up power-meter button:
      this.powerMeter.button.inputEnabled = true;
      this.powerMeter.button.events.onInputOver.add(this.showHandCursor, this);
      this.powerMeter.button.events.onInputOut.add(this.hideHandCursor, this);
      this.powerMeter.button.events.onInputDown.add(this.startPowerMeter, this);
      this.powerMeter.button.events.onInputUp.add(this.kick, this);

      this.powerMeter.button.input.enabled = false;
    },



    // --------------------------- GAME MECHANICS --------------------------- //

    playIntro: function() {
      log(this + '::intro()');

      // show player:
      game.add.tween(this.player.group).to(
        {x: 100}, 500, Phaser.Easing.Bounce.Out, true
      );

      // show targets
      this.targetGroup.forEach(function(target){
        game.add.tween(target.scale).to(
          {x: 1}, 600, Phaser.Easing.Bounce.Out,
          true, 500 + (60*this.targetGroup.getIndex(target))
        );
      }, this);

      // show powerMeter:
      game.add.tween(this.powerMeter).to(
        {y: game.height - 50}, 500, Phaser.Easing.Bounce.Out, true, 1000
      ).onComplete.add(this.reset, this);
    },

    startPowerMeter: function() {

      if(this.gameState !== Config.STATE.IDLE) return;

      this.gameState = Config.STATE.POWER;

      // start power bar animation:
      this.powerMeter.bar.mask.scale.x = 0.1;
      this.powerTween = game.add.tween(this.powerMeter.bar.mask.scale)
        .to({x:1},
            1250,
            Phaser.Easing.Quadratic.InOut,
            true, 0, Number.MAX_VALUE, true
      );
    },

    updatePlayerLimbs: function() {

      // ToDo: Add movement to player elements based on current power

    },

    kick: function() {

      // if ball is active, ignore shoot request:
      if(this.gameState !== Config.STATE.POWER) return;
      log(this + '::kick()');

      // disable power button:
      this.powerMeter.button.input.enabled = false;

      // Kill powertween and kick ball:
      this.powerTween.pause();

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
        (Config.KICK_RANGE.max-Config.KICK_RANGE.min) *
        this.powerMeter.bar.mask.scale.x;

      // FIXED ANGLE FOR TESTING:
      //angle = Phaser.Math.degToRad(-22); // mid target

      // add velocity vector to ball to set it moving:
      this.ball.body.velocity.set(
          Math.cos(angle) * Config.KICK_SPEED,
          Math.sin(angle) * Config.KICK_SPEED
      );
    },

    onBallOutOfBounds: function() {
      log(this + '::onBallOutOfBounds() - trigger MISS animation');

      this.ball.kill();
      this.onTargetMiss();
    },

    // --------------------------- HIT SEQUENCES ---------------------------- //
    onTargetHit: function(idx) {

      this.showTargetHit(idx);
      this.addScore(Config.TARGET_VALUE);
      this.showDude('hit');
    },

    addScore: function(amt) {
      this.score += amt;
      this.scoreBoard.label.text = this.score;
    },

    showTargetHit: function(targetIdx)
    {
      // Spin target:
      // ToDo: spin target with decreasing speed until stop
      var target = this.targetGroup.getAt(targetIdx);
      game.add.tween(target.scale)
        .to({x:0}, 100, Phaser.Easing.Circular.InOut, true, 0, 7, true);

      // get hit anim:
      this.hitAnim.visible = true;
      this.hitAnim.position.setTo(
          this.targetGroup.x + target.x,
          this.targetGroup.y + target.y
      );
      this.hitAnim.stars.animations.play('burst');

      var spd = 1000;
      game.add.tween(this.hitAnim.label.scale)
        .to({x:1.5,y:1.5}, spd, Phaser.Easing.Quadratic.Out, true);

      game.add.tween(this.hitAnim.label)
        .to({alpha: 0}, spd+100, Phaser.Easing.Quadratic.Out, true)
        .onComplete.add(this.onHitAnimComplete, this);
    },

    onHitAnimComplete: function() {
      this.hitAnim.visible = false;
      this.hitAnim.label.alpha = 1;
      this.hitAnim.label.scale.setTo(1, 1);
      this.hitAnim.stars.frame = 'star_1.png';
    },

    // -------------------------- MISS SEQUENCES ---------------------------- //
    onTargetMiss: function() {

      // ToDo: Add MISS animation



      this.reset();
    },

    showDude: function(type) {

      setTimeout(this.reset.bind(this), 1000);

    },

    showHandCursor: function() {
      game.canvas.style.cursor = 'pointer';
    },

    hideHandCursor: function() {
      game.canvas.style.cursor = 'default';
    },

    reset: function() {
      log(this + '::reset()');

      this.gameState = Config.STATE.RESET;

      // reset ball properties:
      this.ball.revive();
      this.ball.reset(this.player.group.x + this.player.group.width + 10, -20);
      this.ball.checkWorldBounds = false;
      this.ball.body.allowGravity = false;

      // drop ball from top of screen:
      game.add.tween(this.ball)
        .to({y: this.ground.y - this.ball.height * 0.5},
            1000, Phaser.Easing.Bounce.Out, true);

      // reset power meter:
      game.add.tween(this.powerMeter.bar.mask.scale)
        .to({x: 0}, 1500, Phaser.Easing.Quadratic.Out, true)
        .onComplete.add(this.onResetComplete,this);
    },

    onResetComplete: function() {
      log(this + '::onResetComplete()');
      this.gameState = Config.STATE.IDLE;

      // enable power button:
      this.powerMeter.button.input.enabled = true;
    },

    toString: function() {
      return 'GameState';
    }

  };

  // The update() method is called every frame
  GameState.prototype.update = function() {

    // add FPS indicator:
    if (game.time.fps !== 0) {
      this.fpsText.setText(game.time.fps + ' FPS');
      this.fpsText.y = 50;
    }

    // Test for target collisions:
    this.targetGroup.forEach(function(target){
      if(game.physics.arcade.collide(this.ball, target)){
        var idx = target.parent.getIndex(target);
        log('hit target: ' + idx);

        this.ball.kill();
        this.onTargetHit(idx);
      }
    }, this);

    // Update player body parts:

  };


  // DEBUG!
  GameState.prototype.render = window.gameDebug;

  // Entry Point:
  var game = window.game = new Phaser.Game(900, 250, Phaser.AUTO, 'kicker');
  game.transparent = true;
  game.state.add('preload', PreloadState, false);
  game.state.add('game', GameState, false);

  game.state.start('preload');

})();
