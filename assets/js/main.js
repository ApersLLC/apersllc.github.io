/*
	Dimension by HTML5 UP
	html5up.net | @ajlkn
	Free for personal and commercial use under the CCA 3.0 license (html5up.net/license)
*/

(function($) {

	var	$window = $(window),
		$body = $('body'),
		$wrapper = $('#wrapper'),
		$header = $('#header'),
		$footer = $('#footer'),
		$main = $('#main'),
		$main_articles = $main.children('article');

	// Breakpoints.
		breakpoints({
			xlarge:   [ '1281px',  '1680px' ],
			large:    [ '981px',   '1280px' ],
			medium:   [ '737px',   '980px'  ],
			small:    [ '481px',   '736px'  ],
			xsmall:   [ '361px',   '480px'  ],
			xxsmall:  [ null,      '360px'  ]
		});

	// Play initial animations on page load.
		$window.on('load', function() {
			window.setTimeout(function() {
				$body.removeClass('is-preload');
			}, 100);
		});

	// Fix: Flexbox min-height bug on IE.
		if (browser.name == 'ie') {

			var flexboxFixTimeoutId;

			$window.on('resize.flexbox-fix', function() {

				clearTimeout(flexboxFixTimeoutId);

				flexboxFixTimeoutId = setTimeout(function() {

					if ($wrapper.prop('scrollHeight') > $window.height())
						$wrapper.css('height', 'auto');
					else
						$wrapper.css('height', '100vh');

				}, 250);

			}).triggerHandler('resize.flexbox-fix');

		}

	// Nav.
		var $nav = $header.children('nav'),
			$nav_li = $nav.find('li');

		// Add "middle" alignment classes if we're dealing with an even number of items.
			if ($nav_li.length % 2 == 0) {

				$nav.addClass('use-middle');
				$nav_li.eq( ($nav_li.length / 2) ).addClass('is-middle');

			}

	// Projects.
	// Builds the gallery, hero/thumbnails, project details and previous/next links for every
	// <article class="project"> from its data-date, so projects always sort by date.
		var $projects = $main_articles.filter('.project'),
			projectList = [],
			months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

		// Accepts "2018-02-28", "2018.2.28" or "2018/02/28".
			var parseDate = function(str) {
				return /^\s*(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(str || '');
			};

			var dateValue = function(str) {
				var m = parseDate(str);
				return m ? (+m[1]) * 10000 + (+m[2]) * 100 + (+m[3]) : 0;
			};

			var dateLabel = function(str) {
				var m = parseDate(str);
				return (m && months[+m[2] - 1]) ? months[+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1] : '';
			};

		// Shows photo #i in a project's hero (instant = skip the fade, used when resetting).
			var showPhoto = function($article, i, instant) {

				var photos = $article.data('photos'),
					$img = $article.find('.project-hero img'),
					current = $article.data('current') || 0;

				if (!photos || !photos[i])
					return;

				clearTimeout($article.data('swapTimer'));

				$article.find('.project-thumbs button')
					.removeClass('active')
					.removeAttr('aria-current')
					.eq(i)
						.addClass('active')
						.attr('aria-current', 'true');

				if (i == current && !$img.hasClass('is-loading'))
					return;

				$article.data('current', i);

				var swap = function() {

					$img.off('.swap');

					if ($img.attr('src') == photos[i].src) {
						$img.removeClass('is-loading');
						return;
					}

					$img
						.one('load.swap error.swap', function() {
							$img.removeClass('is-loading');
						})
						.attr({ src: photos[i].src, alt: photos[i].alt })
						.parent().attr('href', photos[i].src);

				};

				if (instant)
					swap();
				else {
					$img.addClass('is-loading');
					$article.data('swapTimer', setTimeout(swap, 150));
				}

			};

		// Small copy of a photo: images/Work/<date>/<name>.jpg -> images/Work/<date>/thumbs/<name>.jpg
		// (created by tools/make-thumbs.ps1). Falls back to the full photo if the thumbnail is missing.
			var thumbPath = function(src) {
				return src.replace(/([^\/]+)$/, 'thumbs/$1');
			};

			var thumbImg = function(photo, lazy) {
				var $img = $('<img />')
					.one('error', function() {
						$(this).attr('src', photo.src);
					})
					.attr({ alt: '', decoding: 'async' });

				// "loading" must be set before "src", or the browser starts fetching right away.
				if (lazy)
					$img.attr({ loading: 'lazy', src: photo.thumb });
				else
					$img.attr('data-src', photo.thumb);

				return $img;
			};

		// Loads a project's images the first time it is opened: the full-size hero photo and the
		// small strip thumbnails. Also fills in any <img data-src> (e.g. the intro photo).
			var loadHero = function($article) {

				var photos = $article.data('photos'),
					$img = $article.find('.project-hero img'),
					i = $article.data('current') || 0;

				$article.find('img[data-src]').each(function() {
					$(this).attr('src', $(this).attr('data-src')).removeAttr('data-src');
				});

				if (!photos || !photos[i] || $img.attr('src'))
					return;

				$img
					.addClass('is-loading')
					.one('load error', function() {
						$img.removeClass('is-loading');
					})
					.attr({ src: photos[i].src, alt: photos[i].alt })
					.parent().attr('href', photos[i].src);

			};

		// Collect projects that have at least one photo, newest first (same date = page order).
			$projects.each(function(index) {

				var $article = $(this),
					photos = [];

				$article.find('.project-photos img').each(function() {
					var src = $(this).attr('src');
					photos.push({ src: src, thumb: thumbPath(src), alt: $(this).attr('alt') || '' });
				});

				if (!this.id || photos.length == 0) {
					console.warn('Project skipped (needs an id and at least one photo):', this);
					return;
				}

				if (!parseDate($article.attr('data-date')))
					console.warn('Project has no valid data-date (YYYY-MM-DD), so it is listed last:', this.id);

				$article.data('photos', photos);

				projectList.push({
					$article: $article,
					id: this.id,
					value: dateValue($article.attr('data-date')),
					index: index
				});

			});

			projectList.sort(function(a, b) {
				return (b.value - a.value) || (a.index - b.index);
			});

		// Build gallery + each project's extras.
			var $grid = $main_articles.filter('#work').find('.gallery-grid');

			$.each(projectList, function(i, project) {

				var $article = project.$article,
					photos = $article.data('photos'),
					title = $.trim($article.children('h2').first().text()),
					dateAttr = $article.attr('data-date'),
					details = [
						// Temporarily hidden in project modals; data-date is still used for sorting.
						// dateLabel(dateAttr),
						$.trim($article.attr('data-medium') || '')
					].filter(Boolean).join(' \u00B7 '),
					$hero = $('<div class="project-hero"></div>'),
					$stage = $('<div class="project-stage"></div>'),
					$thumbs;

				// Descriptive alt text from the project name.
					$.each(photos, function(n, photo) {
						photo.alt = title + ' - photo ' + (n + 1);
					});

				// Gallery thumbnail.
					$('<li></li>')
						.append(
							$('<a class="gallery-item"></a>')
								.attr('href', '#' + project.id)
								.append(
									$('<span class="gallery-thumb"></span>')
										.append(thumbImg(photos[0], true)),
									$('<span class="gallery-caption"></span>').text(title)
								)
						)
						.appendTo($grid);

				// Hero + previous/next. The full-size photo is loaded by loadHero() when the project opens.
					$hero.append(
						$('<a target="_blank" rel="noopener" title="Open full-size photo in a new tab"></a>')
							.append($('<img />').attr('alt', photos[0].alt))
					);
					$stage.append($hero);

					if (projectList.length > 1) {

						var prev = projectList[(i - 1 + projectList.length) % projectList.length],
							next = projectList[(i + 1) % projectList.length];

						$stage.append(
							$('<a class="project-nav prev"></a>').attr({ href: '#' + prev.id, 'aria-label': 'Previous project' }).text('Previous'),
							$('<a class="project-nav next"></a>').attr({ href: '#' + next.id, 'aria-label': 'Next project' }).text('Next')
						);

					}

				// Thumbnail strip (only when there is more than one photo).
					if (photos.length > 1) {

						$thumbs = $('<ul class="project-thumbs"></ul>');

						$.each(photos, function(n, photo) {
							$('<li></li>')
								.append(
									$('<button type="button"></button>')
										.attr({ 'data-index': n, 'aria-label': 'Show photo ' + (n + 1) })
										.toggleClass('active', n == 0)
										.on('click', function() {
											showPhoto($article, n);
										})
										.append(thumbImg(photo, false))
								)
								.appendTo($thumbs);
						});

					}

				$article.children('h2').first().after($stage, $thumbs);

				if (details)
					$stage.add($thumbs).last().after($('<p class="project-meta"></p>').text(details));

				$article.append($('<a class="project-back" href="#work"></a>').text('\u2190 All projects'));

			});

		// Re-open every project on its hero shot (after the closing fade has finished).
			$window.on('hashchange', function() {
				setTimeout(function() {
					var current = location.hash.substr(1);
					$projects.each(function() {
						if (this.id != current)
							showPhoto($(this), 0, true);
					});
				}, 600);
			});

		// Left/right arrow keys move between projects.
			$window.on('keyup', function(event) {

				if ((event.keyCode != 37 && event.keyCode != 39)
				||	!$body.hasClass('is-article-visible')
				||	$(event.target).is('input, textarea, select'))
					return;

				var $link = $main_articles.filter('.active.project')
					.find(event.keyCode == 37 ? '.project-nav.prev' : '.project-nav.next');

				if ($link.length)
					location.hash = $link.attr('href').substr(1);

			});

	// Main.
		var	delay = 325,
			locked = false;

		// Methods.
			$main._show = function(id, initial) {

				var $article = $main_articles.filter('#' + id);

				// No such article? Bail.
					if ($article.length == 0)
						return;

				// Start loading the project's full-size photo (no-op for non-project articles).
						loadHero($article);

				// Handle lock.

					// Already locked? Speed through "show" steps w/o delays.
						if (locked || (typeof initial != 'undefined' && initial === true)) {

							// Mark as switching.
								$body.addClass('is-switching');

							// Mark as visible.
								$body.addClass('is-article-visible');

							// Deactivate all articles (just in case one's already active).
								$main_articles.removeClass('active');

							// Hide header, footer.
								$header.hide();
								$footer.hide();

							// Show main, article.
								$main.show();
								$article.show();

							// Activate article.
								$article.addClass('active');

							// Unlock.
								locked = false;

							// Unmark as switching.
								setTimeout(function() {
									$body.removeClass('is-switching');
								}, (initial ? 1000 : 0));

							return;

						}

					// Lock.
						locked = true;

				// Article already visible? Just swap articles.
					if ($body.hasClass('is-article-visible')) {

						// Deactivate current article.
							var $currentArticle = $main_articles.filter('.active');

							$currentArticle.removeClass('active');

						// Show article.
							setTimeout(function() {

								// Hide current article.
									$currentArticle.hide();

								// Show article.
									$article.show();

								// Activate article.
									setTimeout(function() {

										$article.addClass('active');

										// Window stuff.
											$window
												.scrollTop(0)
												.triggerHandler('resize.flexbox-fix');

										// Unlock.
											setTimeout(function() {
												locked = false;
											}, delay);

									}, 25);

							}, delay);

					}

				// Otherwise, handle as normal.
					else {

						// Mark as visible.
							$body
								.addClass('is-article-visible');

						// Show article.
							setTimeout(function() {

								// Hide header, footer.
									$header.hide();
									$footer.hide();

								// Show main, article.
									$main.show();
									$article.show();

								// Activate article.
									setTimeout(function() {

										$article.addClass('active');

										// Window stuff.
											$window
												.scrollTop(0)
												.triggerHandler('resize.flexbox-fix');

										// Unlock.
											setTimeout(function() {
												locked = false;
											}, delay);

									}, 25);

							}, delay);

					}

			};

			$main._hide = function(addState) {

				var $article = $main_articles.filter('.active');

				// Article not visible? Bail.
					if (!$body.hasClass('is-article-visible'))
						return;

				// Add state?
					if (typeof addState != 'undefined'
					&&	addState === true)
						history.pushState(null, null, '#');

				// Handle lock.

					// Already locked? Speed through "hide" steps w/o delays.
						if (locked) {

							// Mark as switching.
								$body.addClass('is-switching');

							// Deactivate article.
								$article.removeClass('active');

							// Hide article, main.
								$article.hide();
								$main.hide();

							// Show footer, header.
								$footer.show();
								$header.show();

							// Unmark as visible.
								$body.removeClass('is-article-visible');

							// Unlock.
								locked = false;

							// Unmark as switching.
								$body.removeClass('is-switching');

							// Window stuff.
								$window
									.scrollTop(0)
									.triggerHandler('resize.flexbox-fix');

							return;

						}

					// Lock.
						locked = true;

				// Deactivate article.
					$article.removeClass('active');

				// Hide article.
					setTimeout(function() {

						// Hide article, main.
							$article.hide();
							$main.hide();

						// Show footer, header.
							$footer.show();
							$header.show();

						// Unmark as visible.
							setTimeout(function() {

								$body.removeClass('is-article-visible');

								// Window stuff.
									$window
										.scrollTop(0)
										.triggerHandler('resize.flexbox-fix');

								// Unlock.
									setTimeout(function() {
										locked = false;
									}, delay);

							}, 25);

					}, delay);


			};

		// Articles.
			$main_articles.each(function() {

				var $this = $(this);

				// Close.
					$('<div class="close">Close</div>')
						.appendTo($this)
						.on('click', function() {
							location.hash = '';
						});

				// Prevent clicks from inside article from bubbling.
					$this.on('click', function(event) {
						event.stopPropagation();
					});

			});

		// Events.
			$body.on('click', function(event) {

				// Article visible? Hide.
					if ($body.hasClass('is-article-visible'))
						$main._hide(true);

			});

			$window.on('keyup', function(event) {

				switch (event.keyCode) {

					case 27:

						// Article visible? Hide.
							if ($body.hasClass('is-article-visible'))
								$main._hide(true);

						break;

					default:
						break;

				}

			});

			$window.on('hashchange', function(event) {

				// Empty hash?
					if (location.hash == ''
					||	location.hash == '#') {

						// Prevent default.
							event.preventDefault();
							event.stopPropagation();

						// Hide.
							$main._hide();

					}

				// Otherwise, check for a matching article.
					else if ($main_articles.filter(location.hash).length > 0) {

						// Prevent default.
							event.preventDefault();
							event.stopPropagation();

						// Show article.
							$main._show(location.hash.substr(1));

					}

			});

		// Scroll restoration.
		// This prevents the page from scrolling back to the top on a hashchange.
			if ('scrollRestoration' in history)
				history.scrollRestoration = 'manual';
			else {

				var	oldScrollPos = 0,
					scrollPos = 0,
					$htmlbody = $('html,body');

				$window
					.on('scroll', function() {

						oldScrollPos = scrollPos;
						scrollPos = $htmlbody.scrollTop();

					})
					.on('hashchange', function() {
						$window.scrollTop(oldScrollPos);
					});

			}

		// Initialize.

			// Hide main, articles.
				$main.hide();
				$main_articles.hide();

			// Initial article.
				if (location.hash != ''
				&&	location.hash != '#')
					$window.on('load', function() {
						$main._show(location.hash.substr(1), true);
					});

})(jQuery);