// Test-only local fallback responses, never included in a deployable artifact.
module.exports = {
  'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap':
    "@font-face { font-family: 'Inter'; font-style: normal; font-weight: 100 900; font-display: swap; src: local('Arial'); }",
  'https://fonts.googleapis.com/css2?family=Montserrat+Alternates:wght@500;700&display=swap':
    "@font-face { font-family: 'Montserrat Alternates'; font-style: normal; font-weight: 500; src: local('Arial'); } @font-face { font-family: 'Montserrat Alternates'; font-style: normal; font-weight: 700; src: local('Arial'); }",
};
