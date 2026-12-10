  const SatwaGame = {
    allItemsDB: [],
    activeItems: [],
    selectedCategory: 'satwa',
    currentPage: 0,
    stars: 120,
    currentMode: 'explore',
    quizTarget: null,
    quizScore: 0,

    touchStartX: 0,
    touchStartY: 0,
    isSwiping: false,

    init: function() {
      this.loadBrandLogo();
      this.bindEvents();
      this.bindSwipeEvents();
      AudioEngine.preloadSystem();
      this.fetchData();
    },

    loadBrandLogo: function() {
      const logoUrl = NalqiraConfig.STORAGE_BASE + NalqiraConfig.LOGO_FILE + '?v=' + NalqiraConfig.ASSET_VERSION;
      const mainLogo = document.getElementById('main-logo-img');
      const fallbackSvg = document.getElementById('main-logo-fallback');
      const hudLogo = document.getElementById('hud-logo-img');

      mainLogo.onerror = function() {
        mainLogo.classList.add('hidden');
        fallbackSvg.classList.remove('hidden');
      };
      hudLogo.onerror = function() {
        hudLogo.style.display = 'none';
      };

      mainLogo.src = logoUrl;
      hudLogo.src = logoUrl;
    },

    enterFullscreen: function() {
      const elem = document.documentElement;
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (elem.requestFullscreen) {
          elem.requestFullscreen().catch(function() {});
        } else if (elem.webkitRequestFullscreen) {
          elem.webkitRequestFullscreen();
        }
      }
    },

    toggleFullscreen: function() {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        this.enterFullscreen();
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(function() {});
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      }
    },

    getItemsPerPage: function() {
      const w = window.innerWidth;
      if (w >= 1024) return 8;
      if (w >= 640) return 6;
      return 4;
    },

    getQuizChoiceCount: function() {
      if (this.selectedCategory === 'satwa') {
        return Math.min(4, this.activeItems.length);
      }
      return Math.min(this.getItemsPerPage(), this.activeItems.length);
    },

    fetchData: async function() {
      const statusBar = document.getElementById('home-status-bar');
      const statusEl = document.getElementById('loading-status');
      statusBar.classList.remove('hidden');

      try {
        const response = await fetch(
          NalqiraConfig.SUPABASE_URL + '/rest/v1/learning_items?select=*&order=id.asc',
          {
            headers: {
              'apikey': NalqiraConfig.SUPABASE_ANON_KEY,
              Authorization: 'Bearer ' + NalqiraConfig.SUPABASE_ANON_KEY
            }
          }
        );

        if (!response.ok) throw new Error('HTTP ' + response.status);
        const rows = await response.json();
        const ver = '?v=' + NalqiraConfig.ASSET_VERSION;

        this.allItemsDB = rows.map(function(row) {
          const catKey = (row.category || 'satwa').toLowerCase();
          const catMeta = NalqiraConfig.CATEGORIES[catKey] || { folder: '/' + catKey };
          const catBaseUrl = NalqiraConfig.STORAGE_BASE + catMeta.folder;

          return {
            id: row.id,
            category: catKey,
            name: row.name,
            slug: row.slug,
            bg: row.card_color || '#ffffff',
            imageUrl: catBaseUrl + '/Images/' + row.slug + '.webp' + ver,
            audioUrl: catBaseUrl + '/Audio/' + row.slug + '.mp3' + ver,
            fallbackText: row.name
          };
        });

        this.selectCategory(this.selectedCategory, false);
      } catch (err) {
        statusBar.classList.remove('hidden');
        statusEl.textContent = 'Gagal terhubung ke server. Periksa koneksi internet.';
        showDebugAlert('Supabase Fetch: ' + err.message);
      }
    },

    selectCategory: function(catKey, announceVoice) {
      this.selectedCategory = catKey;
      const catInfo = NalqiraConfig.CATEGORIES[catKey];

      document.querySelectorAll('.cat-pill').forEach(function(btn) {
        btn.classList.toggle('active', btn.getAttribute('data-cat') === catKey);
      });

      if (catInfo) {
        document.getElementById('main-app-title').textContent = catInfo.title;
        document.getElementById('portal-explore-icon').textContent = catInfo.icon;

        if (announceVoice && !AudioEngine.isMuted) {
          AudioEngine.stopAll();
          AudioEngine.speakFallback(catInfo.title);
        }
      }

      this.activeItems = this.allItemsDB.filter(function(item) {
        return item.category === catKey;
      });

      AudioEngine.preloadItems(this.activeItems);

      const statusBar = document.getElementById('home-status-bar');
      const statusEl = document.getElementById('loading-status');
      if (this.activeItems.length > 0) {
        statusBar.classList.add('hidden');
      } else {
        statusBar.classList.remove('hidden');
        statusEl.textContent = 'Kategori ' + catInfo.title + ' belum memiliki data.';
      }
    },

    showScreen: function(screenId) {
      document.getElementById('screen-home').classList.add('hidden');
      document.getElementById('screen-game').classList.add('hidden');
      document.getElementById('screen-reward').classList.add('hidden');
      document.getElementById(screenId).classList.remove('hidden');

      const isHome = (screenId === 'screen-home');
      document.getElementById('btn-back').classList.toggle('hidden', isHome);
      document.getElementById('hud-brand-badge').classList.toggle('hidden', isHome || screenId === 'screen-reward');
      document.getElementById('hud-banner').classList.toggle('hidden', isHome || screenId === 'screen-reward');
    },

    goHome: function() {
      AudioEngine.stopAll();
      this.showScreen('screen-home');
    },

    start: function(mode) {
      this.enterFullscreen();

      if (this.activeItems.length === 0) {
        alert('Data untuk kategori ini masih kosong di tabel Supabase.');
        return;
      }

      this.currentMode = mode;
      this.quizScore = 0;
      this.currentPage = 0;
      this.showScreen('screen-game');

      const paginationBar = document.getElementById('pagination-bar');
      const board = document.getElementById('animals-board');

      if (mode === 'explore') {
        board.classList.remove('quiz-grid');
        paginationBar.classList.remove('hidden');
        document.getElementById('banner-instruction').textContent = 'Ayo ketuk gambarnya untuk berkenalan!';
        document.getElementById('side-label').textContent = 'Lihat Contohnya!';
        document.getElementById('active-animal-visual').innerHTML = NalqiraConfig.CATEGORIES[this.selectedCategory].icon;
        document.getElementById('active-animal-name').textContent = 'Pilih Objek';
        this.renderExplorePage();

        const openingUrl = NalqiraConfig.STORAGE_BASE + NalqiraConfig.SYSTEM_AUDIO_FOLDER + 'opening.mp3';
        AudioEngine.play('opening', openingUrl, 'Ayo ketuk gambarnya untuk berkenalan!');
      } else {
        board.classList.toggle('quiz-grid', this.selectedCategory === 'satwa');
        paginationBar.classList.add('hidden');
        document.getElementById('side-label').textContent = 'Target Kuis';
        this.nextQuizQuestion();
      }
    },

    nextPage: function() {
      if (this.currentMode !== 'explore') return;
      const totalPages = Math.ceil(this.activeItems.length / this.getItemsPerPage());
      if (this.currentPage < totalPages - 1) {
        this.currentPage++;
        this.renderExplorePage('left');
      }
    },

    prevPage: function() {
      if (this.currentMode !== 'explore') return;
      if (this.currentPage > 0) {
        this.currentPage--;
        this.renderExplorePage('right');
      }
    },

    createCardElement: function(item) {
      const self = this;
      const card = document.createElement('div');
      card.className = 'animal-card';
      card.style.backgroundColor = item.bg;

      const img = document.createElement('img');
      img.src = item.imageUrl;
      img.alt = item.name;
      img.className = 'animal-card-img';
      img.onerror = function() {
        this.style.display = 'none';
        const fallbackEmoji = document.createElement('div');
        fallbackEmoji.style.fontSize = '54px';
        fallbackEmoji.textContent = NalqiraConfig.CATEGORIES[self.selectedCategory].icon || '✨';
        card.insertBefore(fallbackEmoji, card.firstChild);
      };

      const label = document.createElement('div');
      label.className = 'animal-card-name';
      label.textContent = item.name;

      card.appendChild(img);
      card.appendChild(label);

      card.addEventListener('click', function(e) {
        if (self.isSwiping) return;
        self.onItemTap(item, card, e);
      });

      return card;
    },

    renderExplorePage: function(slideDirection) {
      const board = document.getElementById('animals-board');
      board.classList.remove('quiz-grid');
      board.innerHTML = '';

      board.classList.remove('slide-left', 'slide-right');
      void board.offsetWidth;
      if (slideDirection === 'left') board.classList.add('slide-left');
      if (slideDirection === 'right') board.classList.add('slide-right');

      const perPage = this.getItemsPerPage();
      const totalPages = Math.max(1, Math.ceil(this.activeItems.length / perPage));
      if (this.currentPage >= totalPages) this.currentPage = totalPages - 1;

      const startIdx = this.currentPage * perPage;
      const pageItems = this.activeItems.slice(startIdx, startIdx + perPage);

      const self = this;
      pageItems.forEach(function(item) {
        board.appendChild(self.createCardElement(item));
      });

      document.getElementById('page-indicator').textContent = 'Geser • Hal ' + (this.currentPage + 1) + ' / ' + totalPages;
      document.getElementById('btn-prev-page').style.visibility = (this.currentPage === 0) ? 'hidden' : 'visible';
      document.getElementById('btn-next-page').style.visibility = (this.currentPage >= totalPages - 1) ? 'hidden' : 'visible';
    },

    triggerCardAnimation: function(cardEl, animClass) {
      cardEl.classList.remove('anim-jelly', 'anim-wiggle', 'anim-correct', 'anim-wrong', 'card-shine');
      void cardEl.offsetWidth;
      cardEl.classList.add(animClass, 'card-shine');
    },

    spawnTapRipple: function(x, y) {
      const ripple = document.createElement('div');
      ripple.className = 'tap-ripple';
      ripple.style.left = x + 'px';
      ripple.style.top = y + 'px';
      document.body.appendChild(ripple);
      setTimeout(function() { ripple.remove(); }, 550);
    },

    onItemTap: function(item, cardEl, event) {
      const rect = cardEl.getBoundingClientRect();
      const cx = event.clientX || (rect.left + rect.width / 2);
      const cy = event.clientY || (rect.top + rect.height / 2);

      this.spawnTapRipple(cx, cy);
      const audioCacheKey = item.category + '_' + item.slug;

      if (this.currentMode === 'explore') {
        const randomAnim = Math.random() > 0.5 ? 'anim-jelly' : 'anim-wiggle';
        this.triggerCardAnimation(cardEl, randomAnim);

        document.getElementById('active-animal-visual').innerHTML =
          '<img src="' + item.imageUrl + '" class="preview-img" onerror="this.outerHTML=\'✨\'">';
        document.getElementById('active-animal-name').textContent = item.name;
        this.spawnSparkles(cx, cy, 10);
        AudioEngine.play(audioCacheKey, item.audioUrl, item.fallbackText);
      } else {
        const self = this;
        const sysAudioBase = NalqiraConfig.STORAGE_BASE + NalqiraConfig.SYSTEM_AUDIO_FOLDER;

        if (item.id === this.quizTarget.id) {
          this.quizScore++;
          this.triggerCardAnimation(cardEl, 'anim-correct');
          this.spawnSparkles(cx, cy, 16);
          AudioEngine.play('correct', sysAudioBase + 'Correct.mp3', 'Benar sekali!');

          if (this.quizScore >= 3) {
            setTimeout(function() { self.triggerVictory(); }, 2100);
          } else {
            setTimeout(function() { self.nextQuizQuestion(); }, 2100);
          }
        } else {
          this.triggerCardAnimation(cardEl, 'anim-wrong');

          const isFirstWrong = Math.random() < 0.5;
          const chosenWrongKey = isFirstWrong ? 'wrong1' : 'wrong2';
          const chosenWrongFile = isFirstWrong ? 'Wrong.mp3' : 'Wrong2.mp3';

          AudioEngine.play(chosenWrongKey, sysAudioBase + chosenWrongFile, 'Ups, coba lagi!');

          setTimeout(function() {
            if (self.currentMode === 'quiz') {
              const targetCacheKey = self.quizTarget.category + '_' + self.quizTarget.slug;
              AudioEngine.playSequence('pertanyaan', targetCacheKey, self.quizTarget.audioUrl, self.quizTarget.name);
            }
          }, 3100);
        }
      }
    },

    nextQuizQuestion: function() {
      const board = document.getElementById('animals-board');
      board.classList.toggle('quiz-grid', this.selectedCategory === 'satwa');
      board.innerHTML = '';

      const choiceCount = this.getQuizChoiceCount();
      const shuffled = this.activeItems.slice().sort(function() { return 0.5 - Math.random(); });
      const choices = shuffled.slice(0, choiceCount);

      this.quizTarget = choices[Math.floor(Math.random() * choices.length)];

      const self = this;
      choices.forEach(function(item) {
        board.appendChild(self.createCardElement(item));
      });

      document.getElementById('banner-instruction').textContent = 'Di manakah ' + this.quizTarget.name + '?';
      document.getElementById('active-animal-visual').innerHTML = '❓';
      document.getElementById('active-animal-name').textContent = this.quizTarget.name;

      const targetCacheKey = this.quizTarget.category + '_' + this.quizTarget.slug;
      AudioEngine.playSequence(
        'pertanyaan',
        targetCacheKey,
        this.quizTarget.audioUrl,
        'Di manakah ' + this.quizTarget.name
      );
    },

    triggerVictory: function() {
      this.stars += 20;
      document.getElementById('star-count').textContent = this.stars;
      this.showScreen('screen-reward');
      this.spawnSparkles(window.innerWidth / 2, window.innerHeight / 2, 24);
      const sysAudioBase = NalqiraConfig.STORAGE_BASE + NalqiraConfig.SYSTEM_AUDIO_FOLDER;
      AudioEngine.play('correct', sysAudioBase + 'Correct.mp3', 'Hebat!');
    },

    spawnSparkles: function(x, y, count) {
      const emojis = ['⭐', '✨', '🌟', '💫', '🎉'];
      for (let i = 0; i < count; i++) {
        const el = document.createElement('div');
        el.className = 'sparkle';
        el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        const angle = Math.random() * Math.PI * 2;
        const dist = 45 + Math.random() * 85;
        el.style.setProperty('--dx', (Math.cos(angle) * dist) + 'px');
        el.style.setProperty('--dy', (Math.sin(angle) * dist - 35) + 'px');
        document.body.appendChild(el);
        setTimeout(function() { el.remove(); }, 750);
      }
    },

    bindSwipeEvents: function() {
      const container = document.getElementById('swipe-board-container');
      const self = this;

      container.addEventListener('touchstart', function(e) {
        self.touchStartX = e.changedTouches[0].screenX;
        self.touchStartY = e.changedTouches[0].screenY;
        self.isSwiping = false;
      }, { passive: true });

      container.addEventListener('touchmove', function(e) {
        if (Math.abs(e.changedTouches[0].screenX - self.touchStartX) > 15) {
          self.isSwiping = true;
        }
      }, { passive: true });

      container.addEventListener('touchend', function(e) {
        self.handleSwipeGesture(self.touchStartX, self.touchStartY, e.changedTouches[0].screenX, e.changedTouches[0].screenY);
        setTimeout(function() { self.isSwiping = false; }, 100);
      }, { passive: true });

      let isMouseDown = false;
      container.addEventListener('mousedown', function(e) {
        isMouseDown = true;
        self.touchStartX = e.screenX;
        self.touchStartY = e.screenY;
        self.isSwiping = false;
      });

      container.addEventListener('mousemove', function(e) {
        if (!isMouseDown) return;
        if (Math.abs(e.screenX - self.touchStartX) > 15) self.isSwiping = true;
      });

      container.addEventListener('mouseup', function(e) {
        if (!isMouseDown) return;
        isMouseDown = false;
        self.handleSwipeGesture(self.touchStartX, self.touchStartY, e.screenX, e.screenY);
        setTimeout(function() { self.isSwiping = false; }, 100);
      });
    },

    handleSwipeGesture: function(startX, startY, endX, endY) {
      const diffX = endX - startX;
      const diffY = endY - startY;

      if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX < 0) this.nextPage();
        else this.prevPage();
      }
    },

    bindEvents: function() {
      const self = this;

      document.querySelectorAll('.cat-pill').forEach(function(btn) {
        btn.addEventListener('click', function() {
          self.enterFullscreen();
          self.selectCategory(btn.getAttribute('data-cat'), true);
        });
      });

      document.getElementById('portal-explore').addEventListener('click', function() { self.start('explore'); });
      document.getElementById('portal-quiz').addEventListener('click', function() { self.start('quiz'); });
      document.getElementById('btn-back').addEventListener('click', function() { self.goHome(); });
      document.getElementById('btn-fullscreen').addEventListener('click', function() { self.toggleFullscreen(); });
      document.getElementById('btn-prev-page').addEventListener('click', function() { self.prevPage(); });
      document.getElementById('btn-next-page').addEventListener('click', function() { self.nextPage(); });
      document.getElementById('btn-replay-audio').addEventListener('click', function() { AudioEngine.replayLast(); });
      document.getElementById('btn-reward-home').addEventListener('click', function() { self.goHome(); });
      document.getElementById('btn-reward-next').addEventListener('click', function() { self.start('quiz'); });
      document.getElementById('btn-mute').addEventListener('click', function() {
        const muted = AudioEngine.toggleMute();
        document.getElementById('btn-mute').textContent = muted ? '🔇' : '🔊';
      });

      window.addEventListener('resize', function() {
        if (!document.getElementById('screen-game').classList.contains('hidden')) {
          if (self.currentMode === 'explore') self.renderExplorePage();
          else self.nextQuizQuestion();
        }
      });
    }
  };

  SatwaGame.init();
