// Must execute before importing mathjax-full/es5/tex-svg.js
if (typeof window !== 'undefined' && !window.MathJax) {
  window.MathJax = {
    tex: {
      inlineMath: [
        ['$', '$'],
        ['\\(', '\\)'],
      ],
    },
    svg: {
      fontCache: 'local',
    },
    startup: {
      typeset: false,
    },
  };
}
