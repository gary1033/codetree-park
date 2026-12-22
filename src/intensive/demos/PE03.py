"""PE03　規則物件保存欄位名，每件商品保存自己的數字。"""
class NonNegative:
    def __set_name__(self, owner, name):
        self.key = "_" + name

    def __get__(self, obj, owner=None):
        if obj is None:
            return self
        return vars(obj)[self.key]

    def __set__(self, obj, value):
        if type(value) is not int or value < 0:
            raise ValueError("數量必須為非負整數")
        vars(obj)[self.key] = value


class Item:
    stock = NonNegative()
    reserved = NonNegative()

    def __init__(self, stock, reserved):
        self.stock = stock
        self.reserved = reserved


a, b = Item(8, 2), Item(6, 1)
print("修改前", vars(a), vars(b))
a.reserved = 3
for bad in [-1, True, 2.5]:
    try:
        a.stock = bad
    except ValueError:
        print("拒絕", repr(bad))
    else:
        raise AssertionError("驗證失效")
assert (a.stock, a.reserved, b.stock, b.reserved) == (8, 3, 6, 1)
print("修改後", vars(a), vars(b))
