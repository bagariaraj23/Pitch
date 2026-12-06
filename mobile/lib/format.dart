/// A shop photo stays as given. A stored photo is rooted on the API so the app does not request it from the device.
String apiMediaUrl(String base, String url) {
  if (url.startsWith('https://') || url.startsWith('http://')) return url;
  if (!url.startsWith('/')) return '';
  final root = base.endsWith('/') ? base.substring(0, base.length - 1) : base;
  return '$root$url';
}

String inr(num paise) {
  final rupees = (paise / 100).round();
  final negative = rupees < 0;
  final digits = rupees.abs().toString();
  if (digits.length <= 3) return '${negative ? '-' : ''}₹$digits';
  final head = digits.substring(0, digits.length - 3);
  final tail = digits.substring(digits.length - 3);
  final grouped = StringBuffer();
  for (var i = 0; i < head.length; i++) {
    final fromEnd = head.length - i;
    if (i > 0 && fromEnd % 2 == 0) grouped.write(',');
    grouped.write(head[i]);
  }
  return '${negative ? '-' : ''}₹$grouped,$tail';
}
