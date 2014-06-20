/**
 * Created with JetBrains PhpStorm.
 * User: kimh
 * Date: 13/09/13
 * Time: 11:23 AM
 */

(function(){

  'use strict';

  /**
   * QuerySelector helpers that automatically return results as iterable arrays
   */
  /*Element.prototype.find = document.find = function(){
    return this.querySelector.apply(this, arguments);
  };
  Element.prototype.findAll = document.findAll = function(){
    var r = this.querySelectorAll.apply(this, arguments);
    return r.length ? Array.prototype.constructor.apply(null,r) : [];
  };*/

  /**
   * JS Class inheritance:
   * @param {Function} superClass
   */
  /*Function.prototype.extends = function(SuperClass)
  {
    // copy basic prototype methods from SuperClass into this:
    this.prototype = new SuperClass();
    this.constructor = this;
    this.prototype._super = new SuperClass();

    // alternate (untested):
    //this.prototype = Object.create(SuperClass.prototype);
    //this.prototype.constructor = this,constructor;
    //this.prototype._super = ;

    return this;
  };*/

  var Utils = {

    getFontStyle: function(size, colour, align) {
      return {
        font: (size || '12') + 'px Open Sans',
        fill: colour || '#FFFFFF',
        align: align || 'left'
      };
    },

    showHandCursor: function() {
      document.getElementsByTagName('canvas')[0].style.cursor = 'pointer';
    },

    hideHandCursor: function() {
      document.getElementsByTagName('canvas')[0].style.cursor = 'default';
    }

  };

  /**
   * Logging helper.
   * @param {...*} args
   */
  window.log = function()
  {
    if(!window.console || !window.console.log || window.DEBUG === false){
      return;
    }
    // ie9 fix:
    if(typeof console.log === 'object'){
      Function.prototype.bind.call(console.log,console)
        .apply(console,arguments);
    } else {
      console.log.apply(console,arguments);
    }
  };

  // drop into window scope:
  window.utils = Utils;

})();
