# Nama  : Fabian Syah Al Ghiffari
# NIM   : [Isi NIM]
# Kelas : 01TPLE010

data_laundry = []

n = int(input("Jumlah data (min 10): "))

for i in range(n):
    print(f"\nData ke-{i+1}")
    nama = input("Nama Pelanggan : ")
    jenis = input("Jenis Baju     : ")
    jumlah = int(input("Jumlah Baju    : "))

    if jenis.lower() == "baju noda":
        tindakan = "Direndam & Dicuci"
        harga = 15000
    else:
        tindakan = "Dicuci"
        harga = 10000

    total = harga * jumlah
    data_laundry.append([nama, jenis, tindakan, harga, jumlah, total])

print("\n" + "-" * 92)
print(f"| {'Nama Pelanggan':<16} | {'Jenis Baju':<14} | {'Tindakan':<19} | {'Harga':<8} | {'Jumlah':<6} | {'Total':<10} |")
print("-" * 92)

for d in data_laundry:
    print(f"| {d[0]:<16} | {d[1]:<14} | {d[2]:<19} | {d[3]:<8} | {d[4]:<6} | {d[5]:<10} |")

print("-" * 92)