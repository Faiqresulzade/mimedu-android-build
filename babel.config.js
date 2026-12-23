module.exports = {
  presets: ['module:@react-native/babel-preset'],
  // Paper-dən yalnız istifadə olunan komponentlər yüklənir.
  env: { production: { plugins: ['react-native-paper/babel'] } },
};
