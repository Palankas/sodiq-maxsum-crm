"""Embed the application's ICO in an unsigned Windows x64 executable."""

from pathlib import Path
from struct import pack, pack_into, unpack_from


def aligned(value, alignment):
    return (value + alignment - 1) // alignment * alignment


def resource_section(icon, section_rva):
    reserved, kind, count = unpack_from("<HHH", icon)
    if (reserved, kind) != (0, 1) or not count:
        raise ValueError("Expected a Windows ICO file")

    images = []
    group = bytearray(icon[:6])
    for index in range(count):
        offset = 6 + 16 * index
        length, start = unpack_from("<II", icon, offset + 8)
        image = icon[start : start + length]
        if len(image) != length or not image:
            raise ValueError("Invalid icon image")
        images.append(image)
        group.extend(icon[offset : offset + 12])
        group.extend(pack("<H", index + 1))

    # Windows traverses type, resource ID and language before reading the data.
    section = bytearray()

    def reserve(length):
        offset = len(section)
        section.extend(bytes(length))
        return offset

    def directory(count):
        offset = reserve(16 + 8 * count)
        pack_into("<H", section, offset + 14, count)
        return offset

    def entry(parent, index, resource_id, target, is_directory=False):
        if is_directory:
            target |= 0x80000000
        pack_into("<II", section, parent + 16 + index * 8, resource_id, target)

    root = directory(2)
    records = []
    for index, (kind, resources) in enumerate(((3, images), (14, [group]))):
        names = directory(len(resources))
        entry(root, index, kind, names, is_directory=True)
        for item, data in enumerate(resources):
            language = directory(1)
            entry(names, item, item + 1, language, is_directory=True)
            record = reserve(16)
            entry(language, 0, 0, record)
            records.append((record, data))

    for record, data in records:
        offset = len(section)
        pack_into("<IIII", section, record, section_rva + offset, len(data), 0, 0)
        section.extend(data)
        reserve(aligned(len(section), 4) - len(section))
    return section


def embed_windows_icon(executable: Path, icon: Path):
    pe = bytearray(executable.read_bytes())
    header = unpack_from("<I", pe, 0x3C)[0]
    if pe[header : header + 6] != b"PE\0\0\x64\x86":
        raise ValueError("Expected a Windows x64 PE executable")
    count = unpack_from("<H", pe, header + 6)[0]
    optional_size = unpack_from("<H", pe, header + 20)[0]
    optional = header + 24
    if unpack_from("<H", pe, optional)[0] != 0x20B:
        raise ValueError("Expected a PE32+ header")
    section_alignment, file_alignment = unpack_from("<II", pe, optional + 32)
    image_size, headers_size = unpack_from("<II", pe, optional + 56)
    resource_directory = optional + 112 + 2 * 8
    certificate_directory = optional + 112 + 4 * 8
    if any(pe[resource_directory : resource_directory + 8]):
        raise ValueError("The executable already contains Windows resources")
    if any(pe[certificate_directory : certificate_directory + 8]):
        raise ValueError("Embed the icon before signing the executable")

    section_header = optional + optional_size + 40 * count
    if section_header + 40 > headers_size or any(pe[section_header : section_header + 40]):
        raise ValueError("No space for the Windows resource section header")

    section_rva = aligned(image_size, section_alignment)
    section_offset = aligned(len(pe), file_alignment)
    section = resource_section(icon.read_bytes(), section_rva)
    raw_size = aligned(len(section), file_alignment)

    pack_into("<H", pe, header + 6, count + 1)
    initialized_size = unpack_from("<I", pe, optional + 8)[0]
    pack_into("<I", pe, optional + 8, initialized_size + raw_size)
    pack_into("<I", pe, optional + 56, aligned(section_rva + len(section), section_alignment))
    pack_into("<I", pe, optional + 64, 0)
    pack_into("<II", pe, resource_directory, section_rva, len(section))
    pack_into(
        "<8sIIIIIIHHI", pe, section_header, b".rsrc", len(section), section_rva,
        raw_size, section_offset, 0, 0, 0, 0, 0x40000040,
    )
    pe.extend(bytes(section_offset - len(pe)))
    pe.extend(section)
    pe.extend(bytes(raw_size - len(section)))

    temporary = executable.with_suffix(".icon.tmp")
    try:
        temporary.write_bytes(pe)
        temporary.replace(executable)
    finally:
        temporary.unlink(missing_ok=True)
