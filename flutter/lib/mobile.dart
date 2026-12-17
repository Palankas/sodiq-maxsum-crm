import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

import 'clinic.dart';

const device = MethodChannel('sm/device');

List<int> remindersFor(List<RowData> visits, DateTime now) {
  final result = <int>{};
  for (final b in visits) {
    if (b['status'] == 'Kelmadi' || b['status'] == 'Keldi') continue;
    final time = DateTime.tryParse("${b['date']}T${b['time']}");
    if (time == null) continue;
    final alarm = time.subtract(const Duration(minutes: 15));
    if (alarm.isAfter(now)) result.add(alarm.millisecondsSinceEpoch);
  }
  return (result.toList()..sort()).take(50).toList();
}

class Teeth extends StatelessWidget {
  final String? selected;
  final Set<String> treated;
  final ValueChanged<String> onPick;
  const Teeth({
    super.key,
    this.selected,
    required this.treated,
    required this.onPick,
  });
  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context).colorScheme;
    Widget half(int group, bool reverse) => Row(
      children: [
        for (int n = 1; n <= 8; n++)
          Expanded(
            child: Builder(
              builder: (ctx) {
                final key = '$group${reverse ? 9 - n : n}';
                final current = selected == key;
                return Semantics(
                  button: true,
                  selected: current,
                  child: InkWell(
                    onTap: () => onPick(key),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 180),
                      height: 44,
                      margin: const EdgeInsets.all(2),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: current
                            ? theme.primary
                            : treated.contains(key)
                            ? theme.primaryContainer
                            : const Color(0xffeff6fa),
                        border: Border.all(
                          color: treated.contains(key)
                              ? theme.primary
                              : const Color(0xffd6e5ec),
                        ),
                        borderRadius: BorderRadius.vertical(
                          top: Radius.circular(group < 3 ? 14 : 7),
                          bottom: Radius.circular(group < 3 ? 7 : 14),
                        ),
                      ),
                      child: FittedBox(
                        child: Text(
                          key,
                          style: TextStyle(
                            fontWeight: FontWeight.w600,
                            color: current ? Colors.white : theme.onSurface,
                          ),
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
      ],
    );
    return Column(
      children: [
        for (final pair in [
          [1, 2],
          [4, 3],
        ])
          if (MediaQuery.sizeOf(context).width >= 940 && treated.isNotEmpty)
            Row(
              children: [
                Expanded(child: half(pair[0], true)),
                const SizedBox(width: 10),
                Expanded(child: half(pair[1], false)),
              ],
            )
          else ...[
            half(pair[0], true),
            half(pair[1], false),
            const SizedBox(height: 6),
          ],
      ],
    );
  }
}
