Page({
  data: {
    imagePath: '',
    watermarkText: '微信水印',
    resultImage: '',
    canvasWidth: 0,
    canvasHeight: 300,
    showCanvas: false
  },

  onTextInput(e) {
    this.setData({
      watermarkText: e.detail.value || '微信水印'
    });
  },

  chooseImage() {
    wx.chooseImage({
      count: 1,
      sourceType: ['album', 'camera'],
      success: (res) => {
        const path = res.tempFilePaths[0];
        wx.getImageInfo({
          src: path,
          success: (info) => {
            const maxWidth = 700;
            const ratio = info.width / info.height;
            const width = Math.min(info.width, maxWidth);
            const height = Math.round(width / ratio);
            this.setData({
              imagePath: path,
              resultImage: '',
              canvasWidth: width,
              canvasHeight: height,
              showCanvas: false
            }, () => {
              this.drawWatermark();
            });
          },
          fail: () => {
            wx.showToast({
              title: '图片信息获取失败',
              icon: 'none'
            });
          }
        });
      }
    });
  },

  drawWatermark() {
    const { imagePath, watermarkText, canvasWidth, canvasHeight } = this.data;
    if (!imagePath) {
      wx.showToast({
        title: '请先选择图片',
        icon: 'none'
      });
      return;
    }

    console.log('开始绘制水印:', { canvasWidth, canvasHeight, watermarkText });

    // 显示canvas开始绘制
    this.setData({ showCanvas: true, resultImage: '' });

    const ctx = wx.createCanvasContext('watermarkCanvas', this);
    const width = canvasWidth;
    const height = canvasHeight;
    const text = watermarkText || '微信水印';
    const padding = 30;
    const fontSize = Math.max(36, Math.round(width / 12));

    console.log('绘制参数:', { width, height, text, fontSize });

    // 先绘制图片
    ctx.drawImage(imagePath, 0, 0, width, height);

    // 设置字体
    ctx.setFontSize(fontSize);
    ctx.setFillStyle('rgba(0, 0, 0, 0.8)');

    // 计算文字位置
    const textWidth = ctx.measureText(text).width;
    const x = width - textWidth - padding;
    const y = height - padding;

    console.log('文字位置:', { x, y, textWidth });

    // 绘制阴影
    ctx.fillText(text, x + 3, y + 3);

    // 绘制红色文字
    ctx.setFillStyle('rgba(255, 0, 0, 1.0)');
    ctx.fillText(text, x, y);

    // 执行绘制
    ctx.draw(false, () => {
      console.log('canvas绘制完成，开始生成临时文件');
      wx.canvasToTempFilePath({
        canvasId: 'watermarkCanvas',
        x: 0,
        y: 0,
        width,
        height,
        destWidth: width,
        destHeight: height,
        success: (res) => {
          console.log('生成临时文件成功:', res.tempFilePath);
          this.setData({
            resultImage: res.tempFilePath,
            showCanvas: false // 隐藏canvas，显示结果图片
          });
          wx.showToast({
            title: '已生成水印',
            icon: 'success',
            duration: 1200
          });
        },
        fail: (err) => {
          console.error('生成临时文件失败:', err);
          this.setData({ showCanvas: false });
          wx.showToast({
            title: '生成失败',
            icon: 'none'
          });
        }
      }, this);
    });
  },

  saveImage() {
    const { resultImage } = this.data;
    if (!resultImage) {
      wx.showToast({
        title: '请先生成水印图片',
        icon: 'none'
      });
      return;
    }

    wx.saveImageToPhotosAlbum({
      filePath: resultImage,
      success: () => {
        wx.showToast({
          title: '保存成功',
          icon: 'success'
        });
      },
      fail: (err) => {
        if (err.errMsg && err.errMsg.includes('auth')) {
          wx.authorize({
            scope: 'scope.writePhotosAlbum',
            success: () => {
              this.saveImage();
            },
            fail: () => {
              wx.showModal({
                title: '授权失败',
                content: '请在设置中允许保存到相册'
              });
            }
          });
        } else {
          wx.showToast({
            title: '保存失败',
            icon: 'none'
          });
        }
      }
    });
  }
});
