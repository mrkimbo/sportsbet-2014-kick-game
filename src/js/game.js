/**
 * Created with WebStorm.
 * User: kimh
 * Date: 3/06/2014
 * Time: 16:37
 */

/* global Phaser, log */

// Dependencies: Phaser 2.0.4 framework

// Copyright © 2014 John Watson
// Licensed under the terms of the MIT License

(function() {

  'use strict';

  var Config = {

    GRAVITY: 980, // pixels/second/second
    KICK_SPEED: 1200,
    TARGET_VALUE: 1000,
    POWER_BAR_SPEED: 800,

    ASSET_PATH: 'img/{RES}/',
    ALLOW_RETINA: false,

    KICK_RANGE: {
      min: Phaser.Math.degToRad(-5),
      max: Phaser.Math.degToRad(-38)
    },

    RESULT: {
      HIT: 'hit',
      MISS: 'miss'
    },

    STATE: {
      INTRO:  'GameState:Intro',
      IDLE:   'GameState:Idle',
      POWER:  'GameState:Power',
      KICK:   'GameState:Kick',
      RESULT: 'GameState:Results',
      RESET:  'GameState:Reset'
    }
  };


  var PreloadState = function() {};
  PreloadState.prototype = {

    create: function() {
      this.initStage();

      // trigger intro scene:
      game.state.start('game');
    },

    initStage: function() {
      var context = game.canvas.getContext('2d'),
        ratio = window.devicePixelRatio,
        folder = 'standard';

      log(this + '::initStage() - PixelDensity: ' + ratio);

      // add smoothing:
      game.stage.smoothed = true;

      /*if(!context) {
        context = game.canvas.getContext('webgl');
        context.drawingBufferWidth *= ratio;
        context.drawingBufferHeight *= ratio;
      }*/

      // detect retina:
      if(Config.ALLOW_RETINA && context && ratio === 2) {
        log(this + '::initStage() - scale for retina');
        var size = new Phaser.Point(game.canvas.width, game.canvas.height);
        game.canvas.width *= ratio;
        game.canvas.height *= ratio;
        context.scale(ratio, ratio);
        game.canvas.style.width = size.x + 'px';
        game.canvas.style.height = size.y + 'px';

        folder = 'retina';
      }

      // Update asset path:
      Config.ASSET_PATH = Config.ASSET_PATH.replace(/\{RES\}/i, folder);
    },

    toString: function() {
      return 'Preload';
    }

  };

  var GameState = function() {

    this.score      = 0;
    this.powerTween = null;
    this.gameState  = Config.STATE.INTRO;
    this.trailPool  = null;
  };

  // -------------------------- GAME BUILD SECTION -------------------------- //
  GameState.prototype = {

    preload: function() {
      log(this + '::preload()');

      game.load.atlasJSONHash(
        'sprites',
        Config.ASSET_PATH + 'sprites.png',
        Config.ASSET_PATH + 'sprites.json'
      );
      game.load.atlasJSONHash(
        'stars',
        Config.ASSET_PATH + 'star_sprite.png',
        Config.ASSET_PATH + 'star_sprite.json'
      );
      game.load.atlasJSONHash(
        'player',
        Config.ASSET_PATH + 'player.png',
        Config.ASSET_PATH + 'player.json'
      );

      //game.load.image('indicator',Config.ASSET_PATH + 'indicator.png');
    },

    create: function() {

      this.createGround();
      this.createPlayer();
      this.createPowerMeter();
      this.createTargets();
      this.createHitSprite();
      this.createBall();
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

      this.player = game.add.sprite(0, 0, 'player', 'player_0.png');
      this.player.position.setTo(-125, this.ground.y - this.player.height + 2);

      this.player.animations.add(
        'idle', ['player_0.png'], 8, false, false
      );
      this.player.animations.add(
        'kick',
        ['player_6.png', 'player_5.png', 'player_4.png', 'player_3.png',
         'player_2.png', 'player_1.png', 'player_0.png', 'player_7.png',
         'player_8.png', 'player_9.png'],
        24, false, false);
      this.player.animations.add(
        'return', [
          'player_9.png', 'player_8.png', 'player_7.png', 'player_0.png'
        ], 8, false, false
      );

      // set initial frame:
      this.player.animations.play('idle');
    },

    createPowerMeter: function() {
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

      // create getter for power value:
      Object.defineProperty(this.powerMeter, 'value', {
        'get': function() {
          return this.bar.mask.scale.x;
        }
      });

      // create reset function:
      this.powerMeter.resetBar = function() {
        game.add.tween(this.powerMeter.bar.mask.scale)
          .to({x: 0}, 1000, Phaser.Easing.Quadratic.Out, true, 400);
      }.bind(this);

      // Power Meter Labels:
      this.instructions = game.add.group();
      this.instructions.hold = this.instructions.create(
        0, 0, 'sprites', 'click_and_hold.png'
      );
      this.instructions.hold.anchor.setTo(0.5, 0.5);
      this.instructions.release = this.instructions.create(
        0, 0, 'sprites', 'release.png'
      );
      this.instructions.release.anchor.setTo(0.5, 0.5);
      this.instructions.release.visible = false;
      this.instructions.currentMessage = null;

      this.instructions.position.setTo(
        this.powerMeter.x - 5,
        game.height - 85
      );

      /*this.indicator = game.add.sprite(
        this.powerMeter.bar.x + 10,
        this.powerMeter.bar.y - 15,
        'indicator', null,
        this.powerMeter
      );
      this.indicator.scale.setTo(0.5, 0.5);*/

      this.instructions.visible = false;
    },

    createTargets: function() {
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
        target.body.setSize(5, target.height * 0.75, 0, 0);
        target.body.allowGravity = false;
        target.body.immovable = true;
        target.scale.x = 0;
      }
      this.targetGroup.position.setTo(this.game.width - 60, 45);
    },

    createBall: function() {
      // Ball:
      this.ball = game.add.sprite(150, -20, 'sprites', 'football.png');
      this.ball.startPos = new Phaser.Point(this.ball.x, this.ball.y);

      this.ball.anchor.setTo(0.5, 0.5);
      game.physics.enable(this.ball, Phaser.Physics.ARCADE);
      this.ball.body.setSize(
        this.ball.width * 0.5,
        this.ball.height * 0.5
      );
      this.ball.events.onOutOfBounds.add(this.onBallOutOfBounds, this);
      this.ball.kill();

      // Ball Trail:
      this.trailBMP = game.add.bitmapData(
        game.width-this.ball.startPos.x,
        game.height
      );
      this.ballTrail = game.add.sprite(this.ball.startPos.x, 0, this.trailBMP);
    },

    createHitSprite: function() {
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

    createGameElements: function() {

      // ScoreBoard:
      this.scoreBoard = game.add.group();
      var bg = game.add.graphics(0, 0);
      bg.lineStyle(1, 0xFFFFFF, 0.5);
      bg.beginFill(0x000000);
      bg.drawRect(0, 0, 100, 20);
      bg.endFill();
      this.scoreBoard.bg = this.scoreBoard.add(bg);

      var style = { font: '16px Open Sans', fill: '#FFFFFF' };
      this.scoreBoard.label = this.scoreBoard.add(
        game.add.text(4, 0, '0', style)
      );
      this.scoreBoard.position.setTo(15, 15);

      // Win/Lose Dude:
      this.dude = game.add.group();
      this.dude.body = this.dude.create(
        0, 0, 'sprites', 'dude.png'
      );
      this.dude.body.anchor.setTo(0.5, 0.5);
      this.dude.rotation = Phaser.Math.degToRad(0);
      this.dude.showPos = new Phaser.Point(game.width - 150, game.height - 80);
      this.dude.hidePos = new Phaser.Point(game.width + 50, game.height + 50);
      this.dude.position.setTo(this.dude.hidePos.x, this.dude.hidePos.y);
      this.dude.visible = false;

      // dummy win/lose messages:
      this.message = game.add.group();
    },

    addListeners: function() {
      // wire up power-meter button:
      this.powerMeter.button.inputEnabled = true;
      this.powerMeter.button.events.onInputOver.add(this.showHandCursor, this);
      this.powerMeter.button.events.onInputOut.add(this.hideHandCursor, this);
      this.powerMeter.button.events.onInputDown.add(this.startPowerMeter, this);
      this.powerMeter.button.events.onInputUp.add(this.kick, this);

      this.powerMeter.button.input.enabled = false;

      // add kick animation event listener:
      this.player.events.onAnimationComplete.add(
        function(sprite, anim) {
          if(anim.name !== 'kick') return;

          setTimeout(function() {
            this.player.animations.play('return');
          }.bind(this), 500);

        }, this
      );
    },



    // --------------------------- GAME MECHANICS --------------------------- //

    playIntro: function() {
      log(this + '::intro()');

      // show player:
      game.add.tween(this.player).to(
        {x: 10}, 500, Phaser.Easing.Bounce.Out, true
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

      // change to release message:
      this.showInstruction(this.instructions.release);

      // start power bar animation:
      this.powerMeter.bar.mask.scale.x = 0.1;
      this.powerTween = game.add.tween(this.powerMeter.bar.mask.scale)
        .to({x:1}, Config.POWER_BAR_SPEED,
            Phaser.Easing.Quadratic.InOut,
            true, 0, Number.MAX_VALUE, true
      );
    },

    /*updatePowerIndicator: function() {
      if(this.gameState !== Config.STATE.POWER) return;

      this.indicator.x = this.powerMeter.bar.x - 10 +
        (this.powerMeter.bar.width * this.powerMeter.value);
    },*/

    updatePlayerLimbs: function() {

      if(this.gameState !== Config.STATE.POWER) return;

      // take 0.2 off value as power meter ranges from 0.1 - 1.0
      var idx = Math.round(6 * this.powerMeter.value - 0.2);
      this.player.frame = idx;

      //log(idx,this.powerMeter.value);
    },

    kick: function() {

      // if ball is active, ignore shoot request:
      if(this.gameState !== Config.STATE.POWER) return;
      this.gameState = Config.STATE.KICK;
      log(this + '::kick()');

      // disable power button:
      this.hideHandCursor();
      this.powerMeter.button.input.enabled = false;
      this.hideInstructions();
      this.powerTween.stop();

      // play kick animation, but set initial frame to match leg position:
      var idx = this.player.frame;
      this.player.animations.play('kick');
      this.player.animations.currentAnim.frame = idx;

      // set angle of kick:
      var angle = Config.KICK_RANGE.min +
        (Config.KICK_RANGE.max-Config.KICK_RANGE.min) *
        this.powerMeter.bar.mask.scale.x;

      // FIXED ANGLE FOR TESTING:
      //angle = Phaser.Math.degToRad(-22); // mid target

      setTimeout(function() {
        // reset ball properties for kick:
        this.ball.body.allowGravity = true;
        this.ball.checkWorldBounds = true;
        this.ball.revive();

        // rotate ball during kick:
        game.add.tween(this.ball)
          .to({rotation: Phaser.Math.degToRad(-720)},
              1000, Phaser.Easing.Linear.None, true);

        // add velocity vector to ball to set it moving:
        this.ball.body.velocity.set(
          Math.cos(angle) * Config.KICK_SPEED,
          Math.sin(angle) * Config.KICK_SPEED
        );
      }.bind(this), 50*(6/idx));
    },

    onBallOutOfBounds: function() {
      //log(this + '::onBallOutOfBounds() - trigger MISS animation');

      this.ball.kill();
      this.onTargetMiss();
    },

    // --------------------------- HIT SEQUENCES ---------------------------- //
    onTargetHit: function(idx) {
      log(this + '::onTargetHit(' + idx + ')');

      this.gameState = Config.STATE.RESULT;

      this.powerMeter.resetBar();
      this.showTargetHit(idx);
      this.addScore(Config.TARGET_VALUE);
      this.showDude(Config.RESULT.HIT);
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
      log(this + '::onTargetMiss()');

      this.gameState = Config.STATE.RESULT;

      //this.showDude(Config.RESULT.MISS);

      // reset power meter immediately on miss:
      this.powerMeter.resetBar();

      setTimeout(this.reset.bind(this), 300);
    },

    showDude: function(type) {
      log(this + '::showDude(' + type + ')');
      this.dude.visible = true;

      switch(type) {
        case Config.RESULT.HIT:
          // ToDo: update dude state for hit
          break;

        case Config.RESULT.MISS:
          // ToDo: update dude state for miss
          break;
      }

      // bring on the big man!
      game.add.tween(this.dude)
        .to({x: this.dude.showPos.x, y: this.dude.showPos.y},
            300, Phaser.Easing.Back.Out, true, 200);

      // DEBUG: hide messaging after delay:
      setTimeout(this.hideDude.bind(this), 1500);
    },

    hideDude: function() {
      // hide the fella and trigger reset:
      game.add.tween(this.dude)
        .to({
          x: this.dude.showPos.x,
          y: game.height + this.dude.body.height*0.5
        }, 1250, Phaser.Easing.Quadratic.In, true)
        .onComplete.add(
        function() {
          this.dude.position.setTo(this.dude.hidePos.x, this.dude.hidePos.y);
          this.dude.visible = false;
          this.reset();
        }, this);
    },

    showHandCursor: function() {
      game.canvas.style.cursor = 'pointer';
    },

    hideHandCursor: function() {
      game.canvas.style.cursor = 'default';
    },

    showInstruction: function(msg) {
      if(msg === this.instructions.currentMessage) return;

      // show desired instruction:
      if(this.instructions.currentMessage) {
        this.instructions.currentMessage.visible = false;
      }
      this.instructions.currentMessage = msg;
      this.instructions.currentMessage.visible = true;

      if(!this.instructions.visible) {
        this.instructions.visible = true;
        this.instructions.scale.setTo(0, 0);
        game.add.tween(this.instructions.scale).to(
          {x: 1, y: 1}, 300, Phaser.Easing.Quadratic.Out, true
        ).onComplete.add(this.startInstructionAnim, this);
      }
    },

    hideInstructions: function() {
      log(this + '::hideInstructions()');
      this.stopInstructionAnim();
      game.add.tween(this.instructions.scale).to(
        {x: 0, y: 0}, 300, Phaser.Easing.Quadratic.Out, true
      ).onComplete.add(
        function() {
          this.instructions.visible = false;
        }, this
      );
    },

    startInstructionAnim: function() {
      this.instructions.anim = game.add.tween(this.instructions.scale)
        .to({x: 0.9, y: 0.9}, 300,
            Phaser.Easing.Quadratic.InOut, true, 0, Number.MAX_VALUE, true);
    },

    stopInstructionAnim: function() {
      this.instructions.anim.stop();
      this.instructions.anim = null;
    },

    reset: function() {
      log(this + '::reset()');

      this.gameState = Config.STATE.RESET;

      // reset ball properties:
      this.ball.revive();
      this.ball.reset(this.ball.startPos.x, -20);
      this.ball.rotation = 0;
      this.ball.scale.setTo(1);
      this.ball.checkWorldBounds = false;
      this.ball.body.allowGravity = false;

      // drop ball from top of screen:
      game.add.tween(this.ball)
        .to({y: this.ground.y - this.ball.height * 0.5},
            1000, Phaser.Easing.Bounce.Out, true)
        .onComplete.add(this.onResetComplete,this);

      // ball rotation during drop:
      game.add.tween(this.ball)
        .to({rotation: Phaser.Math.degToRad(-360)},
            1000, Phaser.Easing.Quadratic.Out, true);
    },

    onResetComplete: function() {
      log(this + '::onResetComplete()');
      this.gameState = Config.STATE.IDLE;

      // enable power button:
      this.powerMeter.button.input.enabled = true;
      this.showInstruction(this.instructions.hold);
    },

    toString: function() {
      return 'GameState';
    }

  };

  GameState.prototype.updateBall = function() {
    this.trailBMP.clear();
    if(this.gameState !== Config.STATE.KICK) return;

    // Shrink ball as is nears targets:
    var shrinkage = 0.15;
    var s = (this.targetGroup.x - this.ball.x) /
      (this.targetGroup.x - this.ball.startPos.x);
    this.ball.scale.setTo(1-shrinkage + (shrinkage * s));

    /*var gradient = this.trailBMP.context.createLinearGradient(
      0,0,this.ball.x,this.trailBMP.height
    );
    gradient.addColorStop(0,'rgba(255,255,255,0)');
    gradient.addColorStop(1,'rgba(255,255,255,1)');
    this.trailBMP.context.fillStyle = gradient;*/

    //this.trailBMP.context.fillRect(0, 0, this.ball.x, this.trailBMP.height);
    //this.trailBMP.bezierCurveTo();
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
        this.ball.kill();
        this.onTargetHit(idx);
      }
    }, this);

    // ToDo: Add ball trail effect
    // ToDo: Add ball shrink nearer target.
    this.updateBall();

    // Update power indicator:
    //this.updatePowerIndicator();

    // Update player elements:
    this.updatePlayerLimbs();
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
