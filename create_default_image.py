from PIL import Image, ImageDraw

# 创建默认文章封面图
width, height = 300, 200
img = Image.new('RGB', (width, height), color='#F5F5F5')
draw = ImageDraw.Draw(img)

# 绘制简单的文档图标
# 外框
margin = 60
x1, y1 = margin, margin
x2, y2 = width - margin, height - margin

draw.rectangle([x1, y1, x2, y2], outline='#CCCCCC', width=2)

# 文档线条
line_y = y1 + 30
for i in range(3):
    draw.line([x1 + 15, line_y + i * 25, x2 - 15, line_y + i * 25], fill='#DDDDDD', width=2)

# 保存
img.save('miniprogram/assets/default-article.png')
print('Created default-article.png')
