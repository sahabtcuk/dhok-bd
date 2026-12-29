(function(){
  const root = document.querySelector('#dhok-inside');
  if(!root) return;

  const cards = root.querySelectorAll('.dh02-card');
  const gather = root.querySelector('.dh02-gather');
  const btnWrap = root.querySelector('.dh02-btn-wrap');

  if(
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ){
    cards.forEach(el => el.classList.add('dh02-show'));
    if(gather) gather.classList.add('dh02-show');
    if(btnWrap) btnWrap.classList.add('dh02-show');
    return;
  }

  if('IntersectionObserver' in window){

    const observer = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){

        if(entry.isIntersecting){

          const el = entry.target;

          if(el.classList.contains('dh02-card')){
            const index = Array.from(cards).indexOf(el);

            setTimeout(function(){
              el.classList.add('dh02-show');
            }, index * 80);
          }else{
            el.classList.add('dh02-show');
          }

          observer.unobserve(el);
        }

      });
    },{
      rootMargin:'0px 0px -10% 0px',
      threshold:.12
    });

    cards.forEach(el => observer.observe(el));
    if(gather) observer.observe(gather);
    if(btnWrap) observer.observe(btnWrap);

  }else{

    cards.forEach(el => el.classList.add('dh02-show'));
    if(gather) gather.classList.add('dh02-show');
    if(btnWrap) btnWrap.classList.add('dh02-show');

  }

})();

(function(){

  const root = document.querySelector('#dhok-benefits');

  if(!root) return;

  const cards = root.querySelectorAll('.dh04-card');

  const reduce =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;


  /* Reduced motion */

  if(reduce){

    cards.forEach(function(card){
      card.classList.add('dh04-show');
    });

    return;
  }


  /* Intersection Observer */

  if('IntersectionObserver' in window){

    const observer = new IntersectionObserver(
      function(entries){

        entries.forEach(function(entry){

          if(!entry.isIntersecting) return;

          const card = entry.target;

          const index =
            Array.from(cards).indexOf(card);

          setTimeout(function(){

            card.classList.add('dh04-show');

          }, index * 90);

          observer.unobserve(card);

        });

      },
      {
        rootMargin:'0px 0px -8% 0px',
        threshold:.12
      }
    );


    cards.forEach(function(card){

      observer.observe(card);

    });

  }else{

    cards.forEach(function(card){

      card.classList.add('dh04-show');

    });

  }

})();

(function(){

  const section =
    document.querySelector('#dhok-howuse');

  if(!section) return;

  const top =
    section.querySelector('.dhok-howuse-top');

  const storage =
    section.querySelector('.dhok-storage');

  const reduce =
    window.matchMedia &&
    window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;


  if(reduce){

    top.classList.add('show');
    storage.classList.add('show');

    return;
  }


  if('IntersectionObserver' in window){

    const observer =
      new IntersectionObserver(
        function(entries){

          entries.forEach(function(entry){

            if(!entry.isIntersecting)
              return;

            top.classList.add('show');

            setTimeout(function(){

              storage.classList.add('show');

            },420);

            observer.unobserve(
              entry.target
            );

          });

        },
        {
          threshold:.12,
          rootMargin:
            '0px 0px -8% 0px'
        }
      );

    observer.observe(section);

  }else{

    top.classList.add('show');
    storage.classList.add('show');

  }

})();