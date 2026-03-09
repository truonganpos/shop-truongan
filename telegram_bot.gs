// ==============================================================================
// FILE: telegram_bot.gs - MODULE GỬI THÔNG BÁO TELEGRAM ĐỘC LẬP
// Tác dụng: Cô lập mã nguồn, mã hóa chống lỗi ký tự đặc biệt làm sập đơn.
// ==============================================================================

var TELEGRAM_TOKEN = '8774722464:AAFrlnuM1iJRiRARn9aL54ppfBIjuBYZX14';
var TELEGRAM_CHAT_ID = '651283687';

function sendTelegramAlert(message) {
  try {
    var url = "https://api.telegram.org/bot" + TELEGRAM_TOKEN + "/sendMessage";
    var payload = {
      "chat_id": TELEGRAM_CHAT_ID,
      "text": message,
      "parse_mode": "HTML" // Định dạng chuẩn chống lỗi ký tự
    };
    var options = {
      "method": "post",
      "contentType": "application/json",
      "payload": JSON.stringify(payload),
      "muteHttpExceptions": true // Ngăn sập API nếu bot Telegram phản hồi chậm
    };
    UrlFetchApp.fetch(url, options);
  } catch (e) {
    // Nếu Telegram lỗi, hệ thống Google Sheets vẫn chạy bình thường không bị kéo sập
  }
}