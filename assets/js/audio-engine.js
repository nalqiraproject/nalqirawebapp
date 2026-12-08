
  const AudioEngine = {
    cache: {},
    currentPlayer: null,
    isMuted: false,
    lastAction: null,

    preloadSystem: function() {
      const self = this;
      const ver = '?v=' + NalqiraConfig.ASSET_VERSION;
      const sysBase = NalqiraConfig.STORAGE_BASE + NalqiraConfig.SYSTEM_AUDIO_FOLDER;

      const systemFiles = [
        { key: 'opening', file: 'opening.mp3' },
        { key: 'pertanyaan', file: 'pertanyaan.mp3' },
        { key: 'correct', file: 'Correct.mp3' },
        { key: 'wrong1', file: 'Wrong.mp3' },
        { key : 'wrong2', file : 'Wrong2.mp3'}
      ];

      systemFiles.forEach(function(sys) {
        if (self.cache[sys.key]) return;
        const audio = new Audio();
        audio.preload = 'auto';
        audio.src = sysBase + sys.file + ver;
        audio.load();
        self.cache[sys.key] = audio;
      });
    },

    preloadItems: function(items) {
      const self = this;
      items.forEach(function(item) {
        const img = new Image();
        img.src = item.imageUrl;

        const cacheKey = item.category + '_' + item.slug;
        if (!self.cache[cacheKey]) {
          const audio = new Audio();
          audio.preload = 'auto';
          audio.src = item.audioUrl;
          audio.load();
          self.cache[cacheKey] = audio;
        }
      });
    },

    stopAll: function() {
      if (this.currentPlayer) {
        this.currentPlayer.onended = null;
        this.currentPlayer.pause();
        this.currentPlayer.currentTime = 0;
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    },

    play: function(cacheKey, fallbackUrl, fallbackText) {
      const self = this;
      this.lastAction = function() { self.play(cacheKey, fallbackUrl, fallbackText); };
      if (this.isMuted) return;

      this.stopAll();

      if (cacheKey && this.cache[cacheKey]) {
        this.currentPlayer = this.cache[cacheKey];
        this.currentPlayer.currentTime = 0;
        this.currentPlayer.play().catch(function() {
          self.speakFallback(fallbackText);
        });
      } else if (fallbackUrl) {
        this.currentPlayer = new Audio(fallbackUrl);
        this.currentPlayer.play().catch(function() {
          self.speakFallback(fallbackText);
        });
      } else {
        this.speakFallback(fallbackText);
      }
    },

    playSequence: function(firstKey, secondKey, secondFallbackUrl, fallbackText) {
      const self = this;
      this.lastAction = function() {
        self.playSequence(firstKey, secondKey, secondFallbackUrl, fallbackText);
      };
      if (this.isMuted) return;

      this.stopAll();

      const firstAudio = this.cache[firstKey];
      if (!firstAudio) {
        this.speakFallback(fallbackText);
        return;
      }

      this.currentPlayer = firstAudio;
      firstAudio.currentTime = 0;

      firstAudio.onended = function() {
        firstAudio.onended = null;
        if (self.isMuted) return;

        const secondAudio = self.cache[secondKey] || (secondFallbackUrl ? new Audio(secondFallbackUrl) : null);
        if (secondAudio) {
          self.currentPlayer = secondAudio;
          secondAudio.currentTime = 0;
          secondAudio.play().catch(function() {
            self.speakFallback(fallbackText);
          });
        }
      };

      firstAudio.play().catch(function() {
        firstAudio.onended = null;
        self.speakFallback(fallbackText);
      });
    },

    replayLast: function() {
      if (typeof this.lastAction === 'function') {
        this.lastAction();
      }
    },

    toggleMute: function() {
      this.isMuted = !this.isMuted;
      if (this.isMuted) this.stopAll();
      return this.isMuted;
    },

    speakFallback: function(text) {
      if (!('speechSynthesis' in window) || !text) return;
      const msg = new SpeechSynthesisUtterance(text);
      msg.lang = 'id-ID';
      msg.pitch = 1.25;
      msg.rate = 0.95;
      window.speechSynthesis.speak(msg);
    }
  };
