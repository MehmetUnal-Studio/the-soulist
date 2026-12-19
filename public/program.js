// Onaylanmış konserler için her afişe ayrı bir satır ekleyin.
// {date:'YYYY-MM-DD', time:'21:30', title:'Sanatçı adı', image:'assets/afis.webp'}
// Tarih ve saat KKTC yerel saatidir. Dikey afiş önerisi 1080 × 1350.
const program = {
  concerts: [],
  genres: [
    {title:'Oldies & Goldies', lines:['Oldies','& Goldies'], image:'assets/vocals.webp', ink:'#ffcf65'},
    {title:'Rock ’n’ Roll', lines:['Rock','’n’ Roll'], image:'assets/stage.webp', ink:'#ff8064'},
    {title:'Rhythm & Blues', lines:['Rhythm','& Blues'], image:'assets/drummer.webp', ink:'#94cec6'},
    {title:'Soul & Jazz', lines:['Soul','& Jazz'], image:'assets/brass.webp', ink:'#f3af79'}
  ]
}
