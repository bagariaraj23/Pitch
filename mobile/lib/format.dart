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
